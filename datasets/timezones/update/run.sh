#!/usr/bin/env bash
# Builds data.json from the latest IANA tz database release (https://www.iana.org/time-zones).
# The source is compiled with zic, then build.py reads each zone's current rule from the compiled
# files. Needs curl, tar, zic and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/src" "$work/zoneinfo"

curl -sfL https://data.iana.org/time-zones/tzdata-latest.tar.gz | tar xz -C "$work/src"
# the files zic builds by default, minus "factory" (a placeholder zone) and "backzone" (pre-1970 data)
sources=(africa antarctica asia australasia europe northamerica southamerica etcetera backward)
(cd "$work/src" && zic -d "$work/zoneinfo" "${sources[@]}")
echo "tzdata $(cat "$work/src/version")"

python3 -I build.py "$work/src" "$work/zoneinfo" "${sources[@]}" > ../data.json
echo "timezones: $(grep -c '"link"' ../data.json) entries"
