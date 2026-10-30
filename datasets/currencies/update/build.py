#!/usr/bin/env python3
"""Writes currencies data.json to stdout from the ISO 4217 list and CLDR.

    build.py <list-one.xml> <cldr dir>

The <cldr dir> holds currencyData.json, territoryInfo.json and likelySubtags.json from cldr-core,
and the extracted cldr-numbers-full package in numbers/. Run via run.sh.

ISO 4217 (the official list) gives the codes, names, numeric codes and decimals. ISO has no symbols
or display rules, so those come from CLDR, in the currency's home locale: the main language of the
most populous country that uses it (EUR -> de-DE, XOF -> fr-CI).
"""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

BIDI = re.compile('[‎‏؜]')


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def iso_currencies(path):
    """{code: (name, numeric, decimals)} for real currencies: no funds, no metals/SDR/test codes."""
    out = {}
    for entry in ET.parse(path).getroot().iter('CcyNtry'):
        code, name = entry.findtext('Ccy'), entry.find('CcyNm')
        decimals = entry.findtext('CcyMnrUnts')
        if not code or code in out or name.get('IsFund') or not decimals.isdigit():
            continue
        out[code] = (name.text.strip(), entry.findtext('CcyNbr'), int(decimals))
    return out


class Cldr:
    def __init__(self, root):
        supplemental = lambda f: load(os.path.join(root, f + '.json'))['supplemental']
        self.regions = supplemental('currencyData')['currencyData']['region']
        self.territories = supplemental('territoryInfo')['territoryInfo']
        self.likely = supplemental('likelySubtags')['likelySubtags']
        self.main = os.path.join(root, 'numbers', 'main')

    def locale_data(self, locale, name):
        path = os.path.join(self.main, locale, name + '.json')
        if not os.path.exists(path):
            return None
        return next(iter(load(path)['main'].values()))['numbers']

    def home_locale(self, code):
        """Locale of the most populous country using the currency (or, if none does, that last did)."""
        current, former = [], []
        for country, entries in self.regions.items():
            for entry in entries:
                info = entry.get(code)
                if info and info.get('_tender') != 'false':
                    (former if '_to' in info else current).append(country)
        countries = current or former
        if not countries:
            return 'en'
        country = max(countries, key=lambda c: float(self.territories.get(c, {}).get('_population', 0)))
        # CLDR leaves out und-XX when it is the global default, English
        lang, script = self.likely.get(f'und-{country}', f'en-Latn-{country}').split('-')[:2]
        for locale in (f'{lang}-{country}', f'{lang}-{script}-{country}', f'{lang}-{script}', lang):
            if self.locale_data(locale, 'currencies') and self.locale_data(locale, 'numbers'):
                return locale
        return 'en'

    def symbol(self, locale, code, narrow_fallback=True):
        """The locale's symbol; where that is just the ISO code, the narrow symbol (₲ for PYG) if any."""
        currencies = self.locale_data(locale, 'currencies')['currencies'].get(code, {})
        symbol = currencies.get('symbol', code)
        if symbol == code and narrow_fallback:
            english = self.locale_data('en', 'currencies')['currencies'].get(code, {})
            symbol = currencies.get('symbol-alt-narrow') or english.get('symbol-alt-narrow') or code
        return BIDI.sub('', symbol)

    def format(self, locale):
        """{amount}/{symbol} template from the locale's currency pattern, e.g. '#,##0.00 ¤'."""
        pattern = self.locale_data(locale, 'numbers')['currencyFormats-numberSystem-latn']['standard']
        pattern = BIDI.sub('', pattern.split(';')[0])
        m = re.fullmatch(r'(¤?)(\s*)([#0,.]+)(\s*)(¤?)', pattern)
        if not m or bool(m[1]) == bool(m[5]):
            sys.exit(f'{locale}: unexpected currency pattern {pattern!r}')
        if m[1]:
            return '{symbol}' + (' ' if m[2] else '') + '{amount}'
        return '{amount}' + (' ' if m[4] else '') + '{symbol}'


def main():
    iso_path, cldr_root = sys.argv[1], sys.argv[2]
    cldr = Cldr(cldr_root)
    out = {}
    for code, (name, numeric, decimals) in sorted(iso_currencies(iso_path).items()):
        home = cldr.home_locale(code)
        out[code] = {
            'name': name,
            'iso': {'numeric': numeric},
            'symbols': {
                'local': cldr.symbol(home, code),
                'international': cldr.symbol('en', code, narrow_fallback=False),  # unambiguous: CA$, HUF
            },
            'decimals': decimals,
            'format': cldr.format(home),
        }
    json.dump({'$schema': './schema.json', **out}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
