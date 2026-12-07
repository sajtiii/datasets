#!/usr/bin/env python3
"""Writes languages data.json to stdout from the ISO 639-3 code table and CLDR.

    build.py <iso-639-3.tab> <cldr dir>

The <cldr dir> holds likelySubtags.json from cldr-core and the extracted cldr-localenames-full
package in localenames/. Run via run.sh.

ISO 639-3 (SIL, the registration authority) gives the languages, codes, scope and type. ISO has no
native names or scripts, so those come from CLDR; where CLDR has nothing they are null. Text
direction is a property of the script, see the scripts dataset.
"""
import csv
import json
import os
import sys

SCOPE = {'I': 'individual', 'M': 'macrolanguage'}  # 'S' (mis, mul, und, zxx) is skipped
TYPE = {'L': 'living', 'E': 'extinct', 'A': 'ancient', 'H': 'historical', 'C': 'constructed'}


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def language_names(root, locale):
    """CLDR language names as written in the given locale, or {} if CLDR has none for it."""
    path = os.path.join(root, 'localenames', 'main', locale, 'languages.json')
    if not os.path.exists(path):
        return {}
    return next(iter(load(path)['main'].values()))['localeDisplayNames']['languages']


def main():
    iso_path, cldr_root = sys.argv[1], sys.argv[2]
    likely = load(os.path.join(cldr_root, 'likelySubtags.json'))['supplemental']['likelySubtags']
    english = language_names(cldr_root, 'en')

    out = {}
    with open(iso_path, encoding='utf-8') as f:
        for row in csv.DictReader(f, delimiter='\t'):
            if row['Scope'] not in SCOPE:
                continue
            # BCP 47 / CLDR style: the two-letter code where one exists
            key = row['Part1'] or row['Id']
            subtags = likely.get(key, '').split('-')
            out[key] = {
                'name': {
                    'en': english.get(key) or row['Ref_Name'],
                    'native': language_names(cldr_root, key).get(key),
                },
                'iso': {
                    'alpha2': row['Part1'] or None,
                    'alpha3': row['Id'],
                    'alpha3b': row['Part2b'] or None,
                },
                'scope': SCOPE[row['Scope']],
                'type': TYPE[row['Language_Type']],
                'script': subtags[1] if len(subtags) > 1 else None,
            }

    json.dump({'$schema': './schema.json', **dict(sorted(out.items()))}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
