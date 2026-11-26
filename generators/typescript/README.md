# TypeScript generator

Follows the shared contract in [`../README.md`](../README.md). This file only covers what is
specific to TypeScript.

## Running it

```sh
cd generators/typescript
npm ci
generate/run.sh
```

`generate.ts` reads `../model.json` and every `datasets/*/schema.json` and `data.json` and writes
TypeScript sources to `src/` and the data to `data/`; `run.sh` adds `generate/files/` and the
repository's `LICENSE` and `NOTICE`, compiles everything with the pinned `tsc` into `lib/`
(JavaScript plus `.d.ts`), and only then replaces `dist/`. `dist/` is the npm package
`@sajtii/datasets`; it is not committed (the release workflow builds it, see `CLAUDE.md`).

The generator and the tests run on Node 24's built-in type stripping, so they need no build step,
but may only use erasable TypeScript syntax (no enums, namespaces or constructor parameter
properties). The generated library is compiled, so it can use any syntax.

```
generate/
  run.sh                     entry point; an optional argument writes somewhere other than dist/
  generate.ts                the generator
  files/                     copied into dist/ as they are: package.json, tsconfig.json
helpers/                     hand-written helper modules, copied into dist/src/helpers/
package.json                 dev tooling only (TypeScript, Node types); dist/ has its own package.json
publish.json                 how the publish workflow builds, tests and releases this language
tests/                       node:test tests of the generated library, type-checked with tsc
dist/
  package.json
  src/Country.ts             one module per entity: the class, its value interfaces and unions
  src/internal/data.ts       lazy loading, entity cache and reverse indexes
  src/index.ts               re-exports every entity module
  lib/                       compiled output, what the package exports
  data/countries.json        the dataset without "$schema", one entry per line
```

## Naming

- Entities are classes in PascalCase: `Country`, `Subdivision`.
- Fields, relation properties and methods are camelCase: `firstDayOfWeek`, `regionCode`,
  `currencyCodes`.
- `date.24hour` becomes `is24Hour`.
- Value types are `readonly` interfaces, and schema enums string-literal unions, named after the
  entity and their JSON path: `countries.phone.prefixes` → `CountryPhonePrefixes`,
  `countries.units.system` → `CountryUnitsSystem` (`'metric' | 'us' | 'uk'`), so values stay
  identical to the JSON.

## Lookups

```ts
static from(code: string): Country       // throws RangeError: Unknown country code "XX"
static tryFrom(code: string): Country | null
```

- Unknown codes throw a `RangeError`, the built-in error for a value outside the allowed set.
- The empty value is `null`, not `undefined`, everywhere: lookups, optional relations, and
  nullable fields from the schema.

## Relations

Relations are getters, so they are resolved when read and cannot be assigned:

```ts
get region(): Region { return Region.from(this.regionCode); }
get locale(): Locale | null { return this.localeCode === null ? null : Locale.from(this.localeCode); }
get currencies(): readonly Currency[] { return this.currencyCodes.map((c) => Currency.from(c)); }
```

- Optional relations are `T | null`, list relations `readonly T[]`.
- Data fields and value types are `readonly` in the types, and frozen with `Object.freeze` at
  runtime, so assigning throws a `TypeError` even from plain JavaScript. Constructors are private.
- Entity modules import each other for relations. The cycles are safe because classes are only
  used inside getters, never while a module is loading.

## Helpers

The helpers in the shared guide are hand-written, one module per entity in `helpers/`
(`Timezone.ts` for Timezone), plus internal modules they share (`number.ts`). Each helper is a
function taking the entity as its first parameter:

```ts
/** The UTC offset in seconds at the moment (now by default). */
export function offsetAt(self: Timezone, at: Date = new Date()): number {
```

The generator copies `helpers/` into `dist/src/helpers/` and adds a method per helper to the
entity, delegating to the function: the doc comment, parameters and return type are copied, so
`timezone.offsetAt(at)` calls `offsetAt(timezone, at)`. For that to work:

- the signature must be on one line, starting `export function name(self: Entity`;
- default values must not refer to `self` (use `seconds: number | null = null` and resolve the
  default inside);
- helpers import entity types with `import type`, so the modules do not load each other.

It refuses to generate if `model.json` lists a helper for an entity whose module does not define
it. `all()` is generated in every entity, not hand-written. Edit the files in `helpers/`, never
their copies in `dist/`.

## Data loading

Lookups are synchronous, and must load only their own dataset. ES modules can only load lazily
with an async `import()`, so `src/internal/data.ts` reads each `data/*.json` on first use with
Node's `createRequire`. The library therefore runs on Node (20+), Bun and Deno; using it in a
browser needs a bundler that resolves `require` of JSON.

## Publishing

The publish workflow publishes the release's `dist/` to npm. Two fields of `dist/package.json` are
only filled in there: `version` (from the release tag; `0.0.0` in the repository) and `repository` (the GitHub
repository the workflow runs in). It publishes with npm trusted publishing, so no token is stored,
and the package gets a provenance statement. `LICENSE` and `NOTICE` are copied into `dist/` by
`run.sh`, and only `lib/`, `data/` and those two files are packed.

## Testing

```sh
cd generators/typescript
npm ci
npm test
```

`npm test` type-checks the tests with `tsc`, then runs them with `node --test`, which gives each
test file its own process. The suite covers everything the shared guide lists. The tests import
`dist/lib/`, so run `generate/run.sh` first.

- `immutability.test.ts` checks both levels: `@ts-expect-error` lines make `tsc` fail if the types
  ever allow an assignment, and the assertions check that the frozen objects reject it at runtime.
- `dataset-integrity.test.ts` reads `../model.json`, so new datasets and relations need no new
  integrity test, but new fields and relations still get a known-value case in `relation.test.ts`.
