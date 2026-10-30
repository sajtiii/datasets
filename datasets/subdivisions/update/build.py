#!/usr/bin/env python3
"""Writes subdivisions data.json to stdout from Debian's iso-codes ISO 3166-2 data.

    build.py <iso_3166-2.json>

ISO does not publish ISO 3166-2 freely; iso-codes tracks every change ISO announces and is what
Linux distributions and most libraries use. Names are as ISO publishes them, which for many
countries is a romanised local name rather than an English one. Run via run.sh.
"""
import json
import sys


def main():
    with open(sys.argv[1], encoding='utf-8') as f:
        entries = json.load(f)['3166-2']
    out = {}
    for e in entries:
        country = e['code'].split('-')[0]
        parent = e.get('parent')
        if parent and '-' not in parent:  # iso-codes gives some parents without the country prefix
            parent = f'{country}-{parent}'
        out[e['code']] = {'country': country, 'name': e['name'], 'type': e['type'], 'parent': parent}

    missing = sorted({v['parent'] for v in out.values() if v['parent'] and v['parent'] not in out})
    if missing:
        sys.exit(f'parents that are not subdivisions: {missing}')
    json.dump({'$schema': './schema.json', **dict(sorted(out.items()))}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
