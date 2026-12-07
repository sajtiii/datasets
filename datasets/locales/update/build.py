#!/usr/bin/env python3
"""Writes locales data.json to stdout from Unicode CLDR.

    build.py <cldr dir>

The <cldr dir> holds likelySubtags.json, weekData.json and coverageLevels.json from cldr-core, and
the extracted cldr-dates-full and cldr-numbers-full packages in dates/ and numbers/. Run via run.sh.

Only locales with a country are included, keyed by their shortest tag: the script appears only
when it is not the default for that language in that country (sr-RS is Cyrillic, sr-Latn-RS is
Latin). Display names are left to the languages and countries datasets (or Intl.DisplayNames), and
text direction is a property of the script, see the scripts dataset.
"""
import json
import os
import re
import sys

# CLDR region codes that are not ISO 3166-1 countries: groupings, Kosovo (user-assigned), ISO's
# exceptionally reserved codes (Ascension, Canary Islands, Ceuta and Melilla…) and pseudo-regions
NOT_COUNTRIES = {'EU', 'EZ', 'UN', 'QO', 'ZZ', 'XA', 'XB', 'XK', 'AC', 'CP', 'DG', 'EA', 'IC', 'TA'}
ISO_DAY = {'mon': 1, 'tue': 2, 'wed': 3, 'thu': 4, 'fri': 5, 'sat': 6, 'sun': 7}


class Cldr:
    def __init__(self, root):
        self.root = root
        supplemental = lambda f: self.load(f + '.json')['supplemental']
        self.likely = supplemental('likelySubtags')['likelySubtags']
        self.first_day = supplemental('weekData')['weekData']['firstDay']
        self.coverage = self.load('coverageLevels.json')['effectiveCoverageLevels']

    def load(self, *parts):
        with open(os.path.join(self.root, *parts), encoding='utf-8') as f:
            return json.load(f)

    def main(self, package, locale, name):
        """Inner dict of <package>/main/<locale>/<name>.json, or None if the locale has no such file."""
        path = os.path.join(self.root, package, 'main', locale, name + '.json')
        return next(iter(self.load(path)['main'].values())) if os.path.exists(path) else None

    def locales(self):
        return sorted(os.listdir(os.path.join(self.root, 'dates', 'main')))

    def maximize(self, tag):
        """(language, script, region) for a tag, filled in from likely subtags."""
        parts = tag.split('-')
        lang = parts[0]
        script = next((p for p in parts[1:] if re.fullmatch(r'[A-Z][a-z]{3}', p)), None)
        region = next((p for p in parts[1:] if re.fullmatch(r'[A-Z]{2}', p)), None)
        probes = [f'{lang}-{script}' if script else None, f'{lang}-{region}' if region else None, lang]
        for probe in filter(None, probes):
            if probe in self.likely:
                _, s, r = self.likely[probe].split('-')[:3]
                return lang, script or s, region or r
        return lang, script, region

    def key(self, lang, script, region):
        """Shortest tag: the script is dropped when it is the default for that language in that region."""
        return f'{lang}-{region}' if self.maximize(f'{lang}-{region}')[1] == script else f'{lang}-{script}-{region}'


def main():
    cldr = Cldr(sys.argv[1])
    out = {}
    for locale in cldr.locales():
        # skip variants (ca-ES-valencia), numeric regions (es-419), root and und
        if not re.fullmatch(r'[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2})?', locale) or locale == 'und':
            continue
        lang, script, region = cldr.maximize(locale)
        # constructed languages (eo, ia, tok) default to the world, 001
        if not re.fullmatch(r'[A-Z]{2}', region or '') or region in NOT_COUNTRIES:
            continue
        key = cldr.key(lang, script, region)
        if key in out:
            continue

        gregorian = cldr.main('dates', locale, 'ca-gregorian')['dates']['calendars']['gregorian']
        numbers = cldr.main('numbers', locale, 'numbers')['numbers']
        symbols = numbers[f"symbols-numberSystem-{numbers['defaultNumberingSystem']}"]
        date = gregorian['dateTimeFormats']['availableFormats']['yMd']
        time = gregorian['timeFormats']['short']
        level = cldr.coverage.get(locale) or cldr.coverage.get(f'{lang}-{script}') or cldr.coverage.get(lang)

        out[key] = {
            'language': lang,
            'country': region,
            'script': script,
            'common': level == 'modern',
            'number': {
                'format': {'decimal': symbols['decimal'], 'group': symbols['group']},
            },
            'date': {
                'first_day_of_week': ISO_DAY[cldr.first_day.get(region, cldr.first_day['001'])],
                '24hour': bool(re.search(r'[Hk]', re.sub(r"'[^']*'", '', time))),
                'format': {
                    'date': date,
                    'time': time,
                    'datetime': gregorian['dateTimeFormats']['short'].replace('{1}', date).replace('{0}', time),
                },
            },
        }

    json.dump({'$schema': './schema.json', **out}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
