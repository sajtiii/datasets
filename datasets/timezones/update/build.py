#!/usr/bin/env python3
"""Writes timezones data.json to stdout from an extracted and zic-compiled tzdata release.

    build.py <tzdata source dir> <compiled zoneinfo dir> <source file>...

Zones and aliases come from the Zone and Link lines of the source files. Each zone's offset and
DST rule come from the POSIX TZ string zic appends to its compiled file. Run via run.sh.
"""
import json
import os
import re
import sys

# e.g. "CET-1CEST,M3.5.0,M10.5.0/3": std name, offset (west-positive), dst name, [dst offset], start, end
POSIX = re.compile(r'''
    (?:<[^>]+>|[A-Za-z]+) (?P<std>[+-]?[\d:]+)
    (?: (?:<[^>]+>|[A-Za-z]+) (?P<dst>[+-]?[\d:]+)?
        ,M(?P<start>[\d.]+)(?:/(?P<start_time>[+-]?[\d:]+))?
        ,M(?P<end>[\d.]+)(?:/(?P<end_time>[+-]?[\d:]+))? )?$''', re.X)


def read_names(src, files):
    """(canonical zones, {alias: target}) from the Zone and Link lines of the source files."""
    zones, links = set(), {}
    for name in files:
        with open(os.path.join(src, name), encoding='utf-8') as f:
            for line in f:
                tokens = line.split('#', 1)[0].split()
                if not tokens:
                    continue
                if 'zone'.startswith(tokens[0].lower()):
                    zones.add(tokens[1])
                elif 'link'.startswith(tokens[0].lower()):
                    links[tokens[2]] = tokens[1]
    return zones, links


def keep(name):
    # bare legacy names (Cuba, PRC, GMT+0…) are dropped; UTC is the one worth keeping
    return '/' in name or name == 'UTC'


def seconds(hms):
    sign = -1 if hms.startswith('-') else 1
    parts = [int(p) for p in hms.lstrip('+-').split(':')] + [0, 0]
    return sign * (parts[0] * 3600 + parts[1] * 60 + parts[2])


def rule(mwd, time):
    month, week, weekday = (int(x) for x in mwd.split('.'))
    return {'month': month, 'week': week, 'weekday': weekday or 7,  # POSIX 0 = Sunday, ISO 7
            'time': seconds(time) if time else 7200}


def zone_rule(compiled, name):
    """{'offset', 'dst'?} from the TZ string on the last line of the compiled zone file."""
    with open(os.path.join(compiled, name), 'rb') as f:
        tz_string = f.read().rstrip(b'\n').rsplit(b'\n', 1)[-1].decode()
    m = POSIX.match(tz_string)
    if not m:
        sys.exit(f'{name}: cannot parse TZ rule {tz_string!r}')
    offset = -seconds(m['std'])
    if not m['start']:
        return {'offset': offset}
    dst = -seconds(m['dst']) if m['dst'] else offset + 3600
    starts, ends = rule(m['start'], m['start_time']), rule(m['end'], m['end_time'])
    if dst < offset:
        # negative DST (Europe/Dublin calls winter time the DST period): present it the usual way;
        # transition times stay valid because each is local time just before its own switch
        offset, dst, starts, ends = dst, offset, ends, starts
    return {'offset': offset, 'dst': {'offset': dst, 'starts': starts, 'ends': ends}}


def main():
    src, compiled, files = sys.argv[1], sys.argv[2], sys.argv[3:]
    zones, links = read_names(src, files)
    out = {name: {**zone_rule(compiled, name), 'link': links.get(name)}
           for name in sorted(n for n in zones | set(links) if keep(n))}
    json.dump({'$schema': './schema.json', **out}, sys.stdout, ensure_ascii=False, indent=4)
    print()


if __name__ == '__main__':
    main()
