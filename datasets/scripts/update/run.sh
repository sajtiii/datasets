#!/usr/bin/env bash
# Builds data.json from the official ISO 15924 code list (Unicode, the registration authority) and
# the latest Unicode CLDR release for English names and text direction. Needs curl and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

curl -sfL -o "$work/iso15924.txt" https://www.unicode.org/iso15924/iso15924.txt

cldr=$(curl -sfL https://registry.npmjs.org/cldr-core/latest | python3 -I -c 'import json, sys; print(json.load(sys.stdin)["version"])')
# script metadata is not part of the cldr-json packages; it lives in the CLDR repository
curl -sfL -o "$work/scriptMetadata.txt" \
    "https://raw.githubusercontent.com/unicode-org/cldr/release-${cldr%%.*}/common/properties/scriptMetadata.txt"
curl -sfL -o "$work/scripts.json" "https://cdn.jsdelivr.net/npm/cldr-localenames-full@$cldr/main/en/scripts.json"
echo "CLDR $cldr"

python3 -I build.py "$work/iso15924.txt" "$work/scriptMetadata.txt" "$work/scripts.json" > ../data.json
echo "scripts: $(grep -c '"numeric"' ../data.json) entries"
