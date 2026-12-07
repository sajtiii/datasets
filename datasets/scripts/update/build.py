#!/usr/bin/env python3
"""Writes scripts data.json to stdout from the ISO 15924 code list and CLDR.

    build.py <iso15924.txt> <scriptMetadata.txt> <cldr en scripts.json>

ISO 15924 (Unicode, the registration authority) gives the scripts, numeric codes and official
names. ISO has no text direction, so that comes from CLDR's script metadata; where CLDR has none
(undeciphered scripts, some variant codes) it is null. Run via run.sh.
"""
import json
import sys

# not writing systems: private use range, inherited/common/unknown, maths, emoji, symbols, unwritten
SPECIAL = {'Qaaa', 'Qabx', 'Zinh', 'Zmth', 'Zsye', 'Zsym', 'Zxxx', 'Zyyy', 'Zzzz'}


def rows(path, encoding='utf-8'):
    with open(path, encoding=encoding) as f:
        for line in f:
            if line.strip() and not line.startswith('#'):
                yield [c.strip() for c in line.split(';')]


def main():
    iso_path, metadata_path, english_path = sys.argv[1:4]
    # scriptMetadata.txt columns: code; rank; sample; origin; density; ID usage; RTL; …
    rtl = {r[0]: r[6] for r in rows(metadata_path)}
    with open(english_path, encoding='utf-8') as f:
        english = next(iter(json.load(f)['main'].values()))['localeDisplayNames']['scripts']

    out = {}
    # iso15924.txt columns: code; N°; English name; French name; PVA; Unicode version; date
    for code, numeric, iso_name, *_ in rows(iso_path, encoding='utf-8-sig'):
        if code in SPECIAL:
            continue
        out[code] = {
            # "Hant" alone is "Traditional"; the stand-alone form is "Traditional Han"
            'name': {'en': english.get(f'{code}-alt-stand-alone') or english.get(code) or iso_name},
            'iso': {'numeric': numeric},
            'direction': {'YES': 'rtl', 'NO': 'ltr'}.get(rtl.get(code)),
        }

    json.dump({'$schema': './schema.json', **dict(sorted(out.items()))}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
