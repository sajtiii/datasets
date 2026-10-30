#!/usr/bin/env python3
"""Writes countries data.json to stdout.

    build.py <sources dir> <datasets dir>

<sources dir> holds iso_3166-1.json (Debian iso-codes), m49.html (UN M49), tlds.txt (IANA root zone),
list-one.xml (ISO 4217), zone.tab (IANA tzdata), phone.json (libphonenumber metadata), flags/ with the
4:3 SVGs from flag-icons (one <alpha2 lowercase>.svg per country) and cldr/ with
territoryInfo.json, likelySubtags.json, measurementData.json and the extracted cldr-localenames-full
package in localenames/. <datasets dir> is the parent datasets folder: regions, locales, currencies
and timezones are read from it so that every reference resolves. Run via run.sh.
"""
import collections
import html
import json
import os
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET

# CLDR's dropdown-style English names that read badly in prose; "&" and "St." are also expanded
NAME_EN_FIX = {
    'CD': 'Democratic Republic of the Congo', 'CG': 'Republic of the Congo',
    'HK': 'Hong Kong', 'MO': 'Macao', 'MM': 'Myanmar',
    'UM': 'United States Minor Outlying Islands', 'VI': 'United States Virgin Islands',
}
REGION_FIX = {'TW': 'AS-EA'}  # not in UN M49
TLD_FIX = {'GB': 'uk'}  # .gb is delegated but unused
CALLING_CODE_FIX = {'PN': '+64', 'GS': '+500'}  # ITU-assigned, not in libphonenumber
# ISO 4217 entries that are not countries
NOT_COUNTRIES = {'ARAB MONETARY FUND', 'EUROPEAN UNION', 'INTERNATIONAL MONETARY FUND (IMF)',
                 'MEMBER COUNTRIES OF THE AFRICAN DEVELOPMENT BANK GROUP',
                 'SISTEMA UNITARIO DE COMPENSACION REGIONAL DE PAGOS "SUCRE"'}


def load(*parts):
    with open(os.path.join(*parts), encoding='utf-8') as f:
        return json.load(f)


def dataset(root, name):
    return {k: v for k, v in load(root, name, 'data.json').items() if k != '$schema'}


# --------------------------------------------------------------------------- sources

def m49_regions(path):
    """{alpha2: lowest-level M49 region code}, or the country's own M49 code where it has no region."""
    with open(path, encoding='utf-8') as f:
        table = re.search(r'<table[^>]*id\s*=\s*"downloadTableEN".*?</table>', f.read(), re.S).group(0)
    cells = lambda row: [html.unescape(re.sub(r'<[^>]+>', '', c)).strip()
                         for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', row, re.S)]
    rows = [cells(r) for r in re.findall(r'<tr[^>]*>(.*?)</tr>', table, re.S)]
    rows = [dict(zip(rows[0], r)) for r in rows[1:]]
    return {r['ISO-alpha2 Code']: r['Intermediate Region Code'] or r['Sub-region Code'] or r['M49 Code']
            for r in rows if r['ISO-alpha2 Code']}


def iso_4217_by_country(path, iso_3166):
    """{alpha2: {currency codes}}. ISO 4217 names countries rather than coding them, so match names."""
    def norm(name):
        name = unicodedata.normalize('NFKD', name.replace('’', "'")).encode('ascii', 'ignore').decode().upper()
        name = re.sub(r'\[.*?\]', '', name)                  # FALKLAND ISLANDS (THE) [MALVINAS]
        name = re.sub(r'^(.*), (.*)$', r'\1 (\2)', name)     # "Korea, Republic of" -> "KOREA (REPUBLIC OF)"
        name = re.sub(r'\bTHE\b', '', name)
        return re.sub(r'[^A-Z()]+', ' ', name).replace('( ', '(').replace(' )', ')').replace('()', '').strip()

    index, short = {}, collections.defaultdict(set)
    for e in iso_3166:
        for field in ('name', 'official_name', 'common_name'):
            if e.get(field):
                index.setdefault(norm(e[field]), e['alpha_2'])
                short[norm(e[field]).split(' (')[0]].add(e['alpha_2'])
    # "HOLY SEE" for "Holy See (Vatican City State)", only where the short form is unambiguous
    index.update({n: next(iter(c)) for n, c in short.items() if len(c) == 1 and n not in index})

    out = collections.defaultdict(set)
    for entry in ET.parse(path).getroot().iter('CcyNtry'):
        name, code = entry.findtext('CtryNm').strip(), entry.findtext('Ccy')
        if name.startswith('ZZ') or name in NOT_COUNTRIES or not code:
            continue
        if norm(name) not in index:
            sys.exit(f'ISO 4217 country {name!r} matches no ISO 3166 country')
        out[index[norm(name)]].add(code)
    return out


def zone_tab(path):
    out = collections.defaultdict(list)
    with open(path, encoding='utf-8') as f:
        for line in f:
            if not line.startswith('#'):
                country, _, zone = line.split('\t')[:3]
                out[country].append(zone.strip())
    return out


def flag_svg(directory, a2):
    """The country's 4:3 flag-icons SVG with the whitespace between tags removed, or None."""
    path = os.path.join(directory, a2.lower() + '.svg')
    if not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as f:
        return re.sub(r'>\s+<', '><', f.read()).strip()


def phone(meta, a2):
    p = meta.get(a2)
    if not p:
        return {'prefixes': {'country': CALLING_CODE_FIX.get(a2), 'international': None, 'national': None},
                'lengths': [], 'pattern': None}
    return {
        'prefixes': {
            'country': '+' + p[0],          # calling code: dialled to reach this country
            'international': p[1] or None,  # IDD / exit code: dialled from here before a foreign number
            'national': p[5] or None,       # trunk prefix: dialled before a domestic number
        },
        'lengths': p[3],
        'pattern': p[2],
    }


class Cldr:
    def __init__(self, root):
        self.root = root
        supplemental = lambda f: load(root, f + '.json')['supplemental']
        self.territory_info = supplemental('territoryInfo')['territoryInfo']
        self.likely = supplemental('likelySubtags')['likelySubtags']
        self.measurement = supplemental('measurementData')['measurementData']

    def territory_names(self, locale):
        path = os.path.join(self.root, 'localenames', 'main', locale, 'territories.json')
        if not os.path.exists(path):
            return {}
        return next(iter(load(path)['main'].values()))['localeDisplayNames']['territories']

    def official_languages(self, a2):
        """Official and de facto official languages, most spoken first, as CLDR tags (zh_Hant -> zh-Hant)."""
        lp = self.territory_info.get(a2, {}).get('languagePopulation', {})
        langs = [l for l, v in lp.items() if v.get('_officialStatus') in ('official', 'de_facto_official')]
        return [l.replace('_', '-') for l in sorted(langs, key=lambda l: -float(lp[l]['_populationPercent']))]

    def units(self, a2):
        m = self.measurement
        temp_us = {k for k, v in m['measurementSystem-category-temperature'].items() if v == 'US'} | {'US'}
        return {
            'system': m['measurementSystem'].get(a2, 'metric').lower(),
            'paper': 'letter' if m['paperSize'].get(a2) == 'US-Letter' else 'a4',
            'temperature': 'fahrenheit' if a2 in temp_us else 'celsius',
        }

    def default_locale(self, a2, official, locales):
        """CLDR's default language for the country if it is official, else the most spoken official
        language that has a locale, else CLDR's default anyway, else English."""
        default = tuple(self.likely.get(f'und-{a2}', f'en-Latn-{a2}').split('-')[:2])
        official_langs = [tuple(self.likely.get(l, l + '-Zzzz').split('-')[:2]) if '-' not in l else tuple(l.split('-'))
                          for l in official]
        candidates = []
        if not official_langs or default[0] in {l for l, _ in official_langs}:
            candidates.append(default)
        candidates += official_langs + [default, ('en', 'Latn')]
        for lang, script in candidates:
            for key in (f'{lang}-{a2}', f'{lang}-{script}-{a2}'):
                if key in locales and locales[key]['script'] == script:
                    return key
        return None


# --------------------------------------------------------------------------- main

def main():
    src, datasets = sys.argv[1], sys.argv[2]
    iso_3166 = load(src, 'iso_3166-1.json')['3166-1']
    regions_by_m49 = {v['m49']: k for k, v in dataset(datasets, 'regions').items()}
    locales = dataset(datasets, 'locales')
    known_currencies = set(dataset(datasets, 'currencies'))
    known_zones = set(dataset(datasets, 'timezones'))

    m49 = m49_regions(os.path.join(src, 'm49.html'))
    with open(os.path.join(src, 'tlds.txt'), encoding='utf-8') as f:
        tlds = {line.strip().lower() for line in f if not line.startswith('#')}
    currencies = iso_4217_by_country(os.path.join(src, 'list-one.xml'), iso_3166)
    zones = zone_tab(os.path.join(src, 'zone.tab'))
    phone_meta = load(src, 'phone.json')['countries']
    cldr = Cldr(os.path.join(src, 'cldr'))
    english = cldr.territory_names('en')

    out = {}
    for e in iso_3166:
        a2 = e['alpha_2']
        region = REGION_FIX.get(a2) or regions_by_m49.get(m49.get(a2))
        if not region:
            sys.exit(f'{a2}: no region (M49 code {m49.get(a2)!r})')
        official = cldr.official_languages(a2)
        native = {}
        for lang in official:
            name = cldr.territory_names(lang).get(a2)
            if name:
                native[lang] = name
        name_en = NAME_EN_FIX.get(a2) or english.get(a2, e.get('common_name', e['name']))
        out[a2] = {
            'name': {
                'en': name_en.replace(' & ', ' and ').replace('St. ', 'Saint '),
                'official': e['name'],
                'native': native,
            },
            'iso': {'alpha3': e['alpha_3'], 'numeric': e['numeric']},
            'flag': {'emoji': e['flag'], 'svg': flag_svg(os.path.join(src, 'flags'), a2)},
            'region': region,
            'tld': TLD_FIX.get(a2) or (a2.lower() if a2.lower() in tlds else None),
            'locale': cldr.default_locale(a2, official, locales),
            'phone': phone(phone_meta, a2),
            'units': cldr.units(a2),
            'currencies': sorted(currencies.get(a2, set()) & known_currencies),
            'timezones': sorted(z for z in zones.get(a2, []) if z in known_zones),
        }

    json.dump({'$schema': './schema.json', **dict(sorted(out.items()))}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
