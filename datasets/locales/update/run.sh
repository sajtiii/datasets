#!/usr/bin/env bash
# Builds data.json from the latest Unicode CLDR release (https://cldr.unicode.org), the source of
# locale data for ICU, browsers and every Intl implementation. Needs curl, tar and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cldr=$(curl -sfL https://registry.npmjs.org/cldr-core/latest | python3 -I -c 'import json, sys; print(json.load(sys.stdin)["version"])')
for f in likelySubtags weekData; do
    curl -sfL -o "$work/$f.json" "https://cdn.jsdelivr.net/npm/cldr-core@$cldr/supplemental/$f.json"
done
curl -sfL -o "$work/coverageLevels.json" "https://cdn.jsdelivr.net/npm/cldr-core@$cldr/coverageLevels.json"
for package in dates numbers; do
    mkdir "$work/$package"
    curl -sfL "https://registry.npmjs.org/cldr-$package-full/-/cldr-$package-full-$cldr.tgz" \
        | tar xz -C "$work/$package" --strip-components=1
done
echo "CLDR $cldr"

python3 -I build.py "$work" > ../data.json
echo "locales: $(grep -c '"first_day_of_week"' ../data.json) entries"
