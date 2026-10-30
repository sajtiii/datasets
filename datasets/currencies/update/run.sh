#!/usr/bin/env bash
# Builds data.json from the official ISO 4217 list (SIX Group, the ISO 4217 maintenance agency) and
# the latest Unicode CLDR release for symbols and display format. Needs curl, tar and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/cldr" "$work/cldr/numbers"

curl -sfL -o "$work/list-one.xml" \
    https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml
echo "ISO 4217 published $(grep -o 'Pblshd="[^"]*"' "$work/list-one.xml" | cut -d'"' -f2)"

cldr=$(curl -sfL https://registry.npmjs.org/cldr-core/latest | python3 -I -c 'import json, sys; print(json.load(sys.stdin)["version"])')
for f in currencyData territoryInfo likelySubtags; do
    curl -sfL -o "$work/cldr/$f.json" "https://cdn.jsdelivr.net/npm/cldr-core@$cldr/supplemental/$f.json"
done
curl -sfL "https://registry.npmjs.org/cldr-numbers-full/-/cldr-numbers-full-$cldr.tgz" \
    | tar xz -C "$work/cldr/numbers" --strip-components=1
echo "CLDR $cldr"

python3 -I build.py "$work/list-one.xml" "$work/cldr" > ../data.json
echo "currencies: $(grep -c '"numeric"' ../data.json) entries"
