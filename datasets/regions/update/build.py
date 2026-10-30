#!/usr/bin/env python3
"""Writes regions data.json to stdout from the UN M49 standard.

    build.py <m49 overview.html>

The UN Statistics Division publishes M49 as an HTML table (its CSV/Excel buttons are generated in
the browser from it). Each country's region is its M49 intermediate region where it has one
(Africa south of the Sahara, Latin America), otherwise its sub-region. Region keys are our own:
the continent code plus the initials of the M49 name, mapped below. Run via run.sh.
"""
import html
import json
import re
import sys

# M49 code -> region key. A region M49 adds or renumbers fails the build instead of disappearing.
REGIONS = {
    '015': 'AF-NA', '011': 'AF-WA', '017': 'AF-MA', '014': 'AF-EA', '018': 'AF-SA',
    '143': 'AS-CA', '030': 'AS-EA', '034': 'AS-SA', '035': 'AS-SE', '145': 'AS-WA',  # AS-SE: AS-SA is taken
    '154': 'EU-NE', '155': 'EU-WE', '151': 'EU-EE', '039': 'EU-SE',
    '021': 'NA-NA', '013': 'NA-CA', '029': 'NA-CB',  # NA-CB: NA-CA is Central America
    '053': 'OC-AU', '054': 'OC-ME', '057': 'OC-MI', '061': 'OC-PO',
    '005': 'SA-SA',  # South America is a single M49 region
}
# M49 puts Antarctica in no region; one region with its own code keeps it resolvable
ANTARCTICA = {'AN-AN': {'name': {'en': 'Antarctica'}, 'm49': '010', 'continent': 'AN'}}


def m49_rows(path):
    with open(path, encoding='utf-8') as f:
        page = f.read()
    table = re.search(r'<table[^>]*id\s*=\s*"downloadTableEN".*?</table>', page, re.S)
    if not table:
        sys.exit('M49 page: English table not found')
    cells = lambda row: [html.unescape(re.sub(r'<[^>]+>', '', c)).strip()
                         for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', row, re.S)]
    rows = [cells(r) for r in re.findall(r'<tr[^>]*>(.*?)</tr>', table.group(0), re.S)]
    return [dict(zip(rows[0], r)) for r in rows[1:]]


def main():
    regions = {}
    for row in m49_rows(sys.argv[1]):
        code = row['Intermediate Region Code'] or row['Sub-region Code']
        if not code:  # Antarctica
            continue
        if code not in REGIONS:
            sys.exit(f"M49 region {code} ({row['Intermediate Region Name'] or row['Sub-region Name']}) has no key in REGIONS")
        key = REGIONS[code]
        regions[key] = {
            'name': {'en': row['Intermediate Region Name'] or row['Sub-region Name']},
            'm49': code,
            'continent': key.split('-')[0],
        }
    missing = sorted(set(REGIONS.values()) - set(regions))
    if missing:
        sys.exit(f'regions no longer in M49: {missing}')
    regions.update(ANTARCTICA)

    json.dump({'$schema': './schema.json', **dict(sorted(regions.items()))}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
