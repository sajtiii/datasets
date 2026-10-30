#!/usr/bin/env bash
# Builds data.json from the latest release of Debian's iso-codes (https://salsa.debian.org/iso-codes-team/iso-codes),
# which tracks ISO 3166-2; ISO itself does not publish the list freely. Needs curl and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

project=https://salsa.debian.org/api/v4/projects/iso-codes-team%2Fiso-codes
tag=$(curl -sfL "$project/repository/tags?order_by=version&sort=desc&per_page=1" \
    | python3 -I -c 'import json, sys; print(json.load(sys.stdin)[0]["name"])')
curl -sfL -o "$work/iso_3166-2.json" \
    "https://salsa.debian.org/iso-codes-team/iso-codes/-/raw/$tag/data/iso_3166-2.json"
echo "iso-codes $tag"

python3 -I build.py "$work/iso_3166-2.json" > ../data.json
echo "subdivisions: $(grep -c '"country"' ../data.json) entries"
