#!/usr/bin/env bash
# Continents are static: the seven-continent model with UN M49 codes. Nothing to fetch.
set -euo pipefail
cd "$(dirname "$0")"

cat > ../data.json <<'EOF'
{
    "$schema": "./schema.json",
    "AF": {
        "name": {
            "en": "Africa"
        },
        "m49": "002"
    },
    "AN": {
        "name": {
            "en": "Antarctica"
        },
        "m49": "010"
    },
    "AS": {
        "name": {
            "en": "Asia"
        },
        "m49": "142"
    },
    "EU": {
        "name": {
            "en": "Europe"
        },
        "m49": "150"
    },
    "NA": {
        "name": {
            "en": "North America"
        },
        "m49": "003"
    },
    "OC": {
        "name": {
            "en": "Oceania"
        },
        "m49": "009"
    },
    "SA": {
        "name": {
            "en": "South America"
        },
        "m49": "005"
    }
}
EOF
