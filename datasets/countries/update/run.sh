#!/usr/bin/env bash
# Builds data.json from official sources where they are freely published: ISO 3166-1 via Debian's
# iso-codes, UN M49 regions, the IANA root zone and tz database, the ISO 4217 list; plus the latest
# Unicode CLDR (names, languages, units), libphonenumber (dialling) and flag-icons (flag SVGs).
# The regions, locales, currencies and timezones datasets are read so every reference resolves.
# Needs curl, tar and python3.
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/cldr/localenames" "$work/tzdata" "$work/flag-icons"
latest() { curl -sfL "https://registry.npmjs.org/$1/latest" | python3 -I -c 'import json, sys; print(json.load(sys.stdin)["version"])'; }

project=https://salsa.debian.org/api/v4/projects/iso-codes-team%2Fiso-codes
tag=$(curl -sfL "$project/repository/tags?order_by=version&sort=desc&per_page=1" \
    | python3 -I -c 'import json, sys; print(json.load(sys.stdin)[0]["name"])')
curl -sfL -o "$work/iso_3166-1.json" "https://salsa.debian.org/iso-codes-team/iso-codes/-/raw/$tag/data/iso_3166-1.json"
curl -sfL -o "$work/m49.html" https://unstats.un.org/unsd/methodology/m49/overview/
curl -sfL -o "$work/tlds.txt" https://data.iana.org/TLD/tlds-alpha-by-domain.txt
curl -sfL -o "$work/list-one.xml" \
    https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml
curl -sfL https://data.iana.org/time-zones/tzdata-latest.tar.gz | tar xz -C "$work/tzdata" zone.tab
mv "$work/tzdata/zone.tab" "$work/zone.tab"

phone=$(latest libphonenumber-js)
curl -sfL -o "$work/phone.json" "https://cdn.jsdelivr.net/npm/libphonenumber-js@$phone/metadata.max.json"
cldr=$(latest cldr-core)
for f in territoryInfo likelySubtags measurementData; do
    curl -sfL -o "$work/cldr/$f.json" "https://cdn.jsdelivr.net/npm/cldr-core@$cldr/supplemental/$f.json"
done
curl -sfL "https://registry.npmjs.org/cldr-localenames-full/-/cldr-localenames-full-$cldr.tgz" \
    | tar xz -C "$work/cldr/localenames" --strip-components=1
flags=$(latest flag-icons)
curl -sfL "https://registry.npmjs.org/flag-icons/-/flag-icons-$flags.tgz" \
    | tar xz -C "$work/flag-icons" --strip-components=1
mv "$work/flag-icons/flags/4x3" "$work/flags"
echo "iso-codes $tag, CLDR $cldr, libphonenumber-js $phone, flag-icons $flags"

python3 -I build.py "$work" ../.. > ../data.json.new
mv ../data.json.new ../data.json
echo "countries: $(grep -c '"alpha3"' ../data.json) entries"
