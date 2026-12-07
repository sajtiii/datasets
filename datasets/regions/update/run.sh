#!/usr/bin/env bash
# Builds data.json from the UN M49 standard (UN Statistics Division,
# https://unstats.un.org/unsd/methodology/m49/). Needs curl and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

curl -sfL -o "$work/m49.html" https://unstats.un.org/unsd/methodology/m49/overview/

python3 -I build.py "$work/m49.html" > ../data.json
echo "regions: $(grep -c '"m49"' ../data.json) entries"
