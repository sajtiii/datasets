#!/usr/bin/env bash
# Builds data.json from the official ISO 639-3 code table (SIL International, the registration
# authority) and the latest Unicode CLDR release for native names and scripts.
# Needs curl, tar and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/cldr" "$work/cldr/localenames"

curl -sfL -o "$work/iso-639-3.tab" https://iso639-3.sil.org/sites/iso639-3/files/downloads/iso-639-3.tab

cldr=$(curl -sfL https://registry.npmjs.org/cldr-core/latest | python3 -I -c 'import json, sys; print(json.load(sys.stdin)["version"])')
curl -sfL -o "$work/cldr/likelySubtags.json" "https://cdn.jsdelivr.net/npm/cldr-core@$cldr/supplemental/likelySubtags.json"
curl -sfL "https://registry.npmjs.org/cldr-localenames-full/-/cldr-localenames-full-$cldr.tgz" \
    | tar xz -C "$work/cldr/localenames" --strip-components=1
echo "CLDR $cldr"

python3 -I build.py "$work/iso-639-3.tab" "$work/cldr" > ../data.json
echo "languages: $(grep -c '"alpha3"' ../data.json) entries"
