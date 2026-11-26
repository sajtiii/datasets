#!/usr/bin/env bash
# Builds the PHP library: generated sources and data. Replaces the output directory only if the
# generator succeeds.
#
#     generators/php/generate/run.sh [output dir, default generators/php/dist]
set -euo pipefail
out=$(realpath -m "${1:-$(dirname "$0")/../dist}")
cd "$(dirname "$0")"

work=$(mktemp -d ../.build-XXXXXX)
trap 'rm -rf "$work"' EXIT

php generate.php "$work"

rm -rf "$out"
mv "$work" "$out"
echo "built $out"
