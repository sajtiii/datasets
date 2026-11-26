#!/usr/bin/env bash
# Builds the TypeScript library: generated sources and data, files/ copied as they are, the
# licence files, then compiled to lib/. Replaces the output directory only if every step passes.
#
#     generators/typescript/generate/run.sh [output dir, default generators/typescript/dist]
set -euo pipefail
out=$(realpath -m "${1:-$(dirname "$0")/../dist}")
cd "$(dirname "$0")"

# inside the generator folder, so tsc finds node_modules/@types/node
work=$(mktemp -d ../.build-XXXXXX)
trap 'rm -rf "$work"' EXIT

node generate.ts "$work"
cp -R files/. ../../../LICENSE ../../../NOTICE "$work"/
../node_modules/.bin/tsc -p "$work/tsconfig.json"

rm -rf "$out"
mv "$work" "$out"
echo "built $out"
