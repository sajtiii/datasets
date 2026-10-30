# datasets

Reference data (countries, currencies, timezones, languages, …) as JSON keyed by standard codes,
regenerated from upstream sources by a scheduled GitHub Action, plus generators that turn the JSON
into libraries for several programming languages.

```
datasets/<name>/
  data.json          generated; never edit by hand
  schema.json        JSON Schema 2020-12 for one entry
  update/
    run.sh           entry point: fetch the latest sources, write ../data.json
    build.py         optional: the transformation, when it is more than a few lines of shell
generators/
  README.md          language-neutral contract every generator follows
  model.json         the contract's entities, relations and helpers, machine-readable
  <language>/
    README.md        what is specific to that language
    generate…        the generator
    helpers/         hand-written helper methods, merged into the generated entities
    tests/           tests of the generated library
    publish.json     how the publish workflow builds, tests and releases it
    dist/            the generated library; committed, never edited by hand
composer.json        the PHP package (Packagist reads it from the repository root)
.gitattributes       keeps only the PHP package in the archive Composer downloads
LICENSE, NOTICE      MIT for the code; the data sources and their terms
.github/workflows/   update.yml (data), generate.yml (libraries), release.yml + publish.yml
                     (releases)
```

## Always add tests

Every change comes with tests, and the full suite of every language passes before the work is done.

- **Generator or contract changes:** add or update tests in `generators/<language>/tests/` for each
  language the change affects.
- **New field or relation in a dataset:** add a known-value case for it to every language's suite
  (`RelationTest` in PHP, `relation.test.ts` in TypeScript). The `model.json`-driven integrity
  tests already load every entity and
  resolve every relation, but they cannot tell a wrong code from the right one.
- **New language:** the suite listed under "Tests" in `generators/README.md`, run by its
  `publish.json` `test` command, so `generate.yml` and `publish.yml` run it.
- **Dataset update scripts** have no unit tests; their checks are the two schema validations and
  comparing the new `data.json` with the old one (below), and the language suites then exercise
  the data.

## Generated output: `dist/`

Each `generators/<language>/dist/` is the publishable library, generated from `datasets/`,
`generators/model.json` and the generator.

- **Never edit it by hand.** Change the generator (or the data) and regenerate.
- **Regenerate and commit it together with** any change to a dataset, `model.json` or the
  generator; it embeds the data, so it goes stale otherwise.
- **A test guards it:** the suite regenerates into a temporary folder and fails if `dist/` differs
  (`DistTest` in PHP, `dist.test.ts` in TypeScript), and `generate.yml` regenerates and commits
  it on every pull request that changes data or generators.
- **Its package manifest is separate from the generator's dev tooling**, so the published library
  has no development dependencies: `dist/package.json` for TypeScript, and for PHP the root
  `composer.json`, because Packagist only reads a manifest at the repository root (see
  `generators/php/README.md`).

## Adding or changing data

### Principles

- **Official sources first.** Use the body that publishes the standard (ISO via its maintenance
  agency, IANA, the UN, Unicode). Only where it does not publish freely, use the most widely trusted
  derivative and say so in `run.sh` (e.g. Debian iso-codes for ISO 3166, because ISO sells it).
- **Credit every source in `NOTICE`**, with its licence or terms, when a dataset starts using it.
- **Always the latest release**, resolved at run time (npm `latest`, `tzdata-latest`, the newest
  git tag). Never pin a version in a script. Prefer releases over unreleased branches.
- **No invented values.** Where the source has no data, use `null` (or omit an optional object),
  rather than a fallback that looks like real data.
- **Hand corrections are a last resort:** a named `*_FIX` dict at the top of `build.py`, one entry
  per code, with a comment saying why the source is wrong or missing it.
- **Fail loudly on surprises.** If a source adds a code the build cannot map, or a pattern stops
  parsing, exit non-zero with a message naming the value, rather than skipping it.

### Data shape

- Keys are the standard code for the entity (`HU`, `HUF`, `Europe/Budapest`, `hu-HU`), sorted.
- Field names are `snake_case`.
- Related values are grouped in objects so new variants can be added without new top-level fields:
  `symbols: {local, international}`, `phone.prefixes`, `number.format`, `date.format`.
- Codes from an ISO standard go under `iso` (`iso.alpha3`, `iso.numeric`); UN M49 numbers are `m49`.
- **Normalised like relational tables:** an entity points at another by holding its code
  (`region`, `country`, `language`, `script`, `currencies[]`). Do not copy data that another
  dataset owns: text direction lives only on scripts, display names of languages and countries
  only on their own datasets.
- One-to-many children stay in their own dataset with a parent key (subdivisions → `country`),
  rather than nested inside the parent.
- Units: offsets and times of day in seconds; weekdays as ISO numbers (1 = Monday … 7 = Sunday).

### Adding a dataset

1. Create `datasets/<name>/schema.json`. Copy the structure of an existing one: a top-level object
   with `"properties": {"$schema": {"type": "string"}}`, one `patternProperties` entry whose
   pattern matches the keys, and `"additionalProperties": false` at every level. Give non-obvious
   fields a `description`, including their source.
2. Create `datasets/<name>/update/run.sh` (executable) following the existing ones:
   - `set -euo pipefail` and `cd "$(dirname "$0")"`, so it works from any directory;
   - a temporary work directory, removed by a `trap … EXIT`;
   - downloads with `curl -sfL`, so an HTTP error fails the run;
   - echo the source versions used, and the entry count at the end.
3. Put the transformation in `update/build.py` if it is more than trivial: standard library only,
   run with `python3 -I`, reading source paths from its arguments and writing the JSON to stdout.
   Output `{"$schema": "./schema.json", ...entries}` with `ensure_ascii=False, indent=4` and a
   trailing newline.
4. If it references another dataset, read that dataset's `data.json` (`../../<other>/data.json`
   from `update/`) and only emit codes that exist there.
5. Write the output to a temporary file and move it into place (`> ../data.json.new` then `mv`),
   so a failed run never leaves a half-written `data.json`. Countries does this; the older scripts
   still redirect straight into `data.json`.
6. Run it and validate:
   ```sh
   bash datasets/<name>/update/run.sh
   pipx run check-jsonschema --check-metaschema datasets/<name>/schema.json
   pipx run check-jsonschema --schemafile datasets/<name>/schema.json datasets/<name>/data.json
   ```
7. Add the entity, and any relations it has, to `generators/README.md` and `generators/model.json`,
   then rerun every generator (`php generators/php/generate.php`,
   `node generators/typescript/generate.ts`, …) to check them locally. Their output does not have
   to be committed by hand: `generate.yml` regenerates and commits it on the pull request.
8. Add known-value tests for the new entity and its relations to every language's suite, and run
   every suite.

The workflow finds every `datasets/*/update/run.sh` by itself; nothing needs registering.

### Changing an existing dataset

Change `update/build.py` (or `run.sh`) and `schema.json` together, run the update, validate, and
compare the new `data.json` with the old one: unexpected differences usually mean a source changed.
If the change renames or moves a field, or adds a relation, update `generators/README.md` and
`generators/model.json` too. Update the tests that cover the changed field and run every
language's suite locally; on the pull request, `generate.yml` regenerates the committed libraries,
which embed the data, and runs the suites again.

## Adding a helper method

Helpers are hand-written, so each one is written once per language, and they must behave
identically everywhere.

1. Define it in the "Helpers" section of `generators/README.md`, language-neutrally and exactly:
   inputs, defaults, rounding, edge cases. Prefer the entity's own data over the runtime's (like
   the timezone helpers, which use the stored DST rule, not the host's tz database), so every
   language gives the same answer.
2. Add its `snake_case` name under the entity's dataset in `model.json` `helpers`. Every generator
   then refuses to build until the helper exists in that language.
3. Implement it in every language's `helpers/` (`generators/php/helpers/<Entity>Helpers.php`,
   `generators/typescript/helpers/<Entity>.ts`, …), following the language README.
4. Add the same known-value cases, edge cases included, to every language's helper tests
   (`HelperTest` in PHP, `helpers.test.ts` in TypeScript).

## Adding a generator for a new language

1. Read `generators/README.md`. It is the contract: entities, `from`/`tryFrom`, field rules,
   forward and reverse relations, lazy loading. It must stay language-neutral. The generator reads
   entities and relations from `generators/model.json` rather than hard-coding them;
   `generators/php/generate.php` is the reference implementation.
2. Create `generators/<language>/README.md` with only what is specific to that language, in the
   same sections as the existing ones (`typescript/`, `php/`, `python/`):
   - **Naming:** class, field and property casing; the rename for `date.24hour`; how schema enums
     map to the language's enum type with values identical to the JSON.
   - **Lookups:** the exact signatures of `from` and `tryFrom`, the error type for an unknown code
     (the language's standard invalid-argument error), and the empty value. If `from` is reserved
     or unidiomatic, define the equivalent (Python uses `from_` / `try_from`).
   - **Relations:** which lazy, read-only property feature implements them (getters, property
     hooks, `@property`, …), their types for optional and list relations, and how immutability is
     expressed.
   - **Helpers:** how the hand-written helpers are merged into the generated entities (traits in
     PHP, delegating methods in TypeScript, …).
3. Implement the generator in that folder. It must cover every dataset, relation and helper in the
   shared guide, skip the `"$schema"` key, generate types from `schema.json`, and load each dataset
   only when it is first used. It must refuse to generate when a helper `model.json` lists is
   missing. Write the output to `generators/<language>/dist/` and commit it.
4. Add the test suite described under "Tests" in `generators/README.md` in
   `generators/<language>/tests/`, using the language's standard test framework as a dev
   dependency outside `dist/`. Document how to run it in the language README.
5. Add `generators/<language>/publish.json` (`provider`, `toolchain`, `toolchain_version`, and the
   `install`, `build` and `test` commands; `package` is the folder to publish). That is all the
   workflows need: `generate.yml` and `publish.yml` find every language through it. If its
   toolchain is new, add its setup step to both, and if its provider is new, add its publish step
   to `publish.yml`, guarded by `matrix.language.toolchain` / `matrix.language.provider`. The
   package must ship `LICENSE` and `NOTICE`, and take its version from the release.
6. If the language exposes something the contract does not cover yet, add it to the shared guide in
   language-neutral terms first, then to every language README.

## Releasing

Every language is released together, under one version, as a **GitHub release**. Releases are
automatic: **merging into the default branch releases it**, as long as the push changes a
published package (anything under `generators/*/dist/`, `composer.json`, `LICENSE`, `NOTICE` or
`.gitattributes`). Merging the data-update pull request therefore releases the new data.

- **Version:** `MAJOR.YYYYMMDD.N`, tagged `vMAJOR.YYYYMMDD.N`: the release date, `N` counting
  releases on the same day from 0 (`v1.20261030.0`). Data updates keep `MAJOR`, so users on `^1`
  get them automatically.
- **Breaking changes** (a renamed or removed field, entity or relation, or a changed type) need a
  new `MAJOR`, which is never automatic: merge the change, then publish a release `v2.YYYYMMDD.0`
  by hand. Automatic releases continue from the highest `MAJOR` that exists.
- **`.github/workflows/release.yml`** runs on every push to the default branch that touches those
  paths. It works out the next version (skipping a commit that is already released, so re-runs
  are safe), builds and tests every language at that commit as a dry run, and only if that passes
  creates the release with generated notes and publishes it. A release created with the workflow
  token does not trigger other workflows, so it calls `publish.yml` directly instead of relying
  on the release event.
- **Releasing by hand** (the `MAJOR` bump, or a release the automation skipped) still works:
  publishing a release triggers `publish.yml` through the release event. The default branch must
  contain every regenerated `dist/`, and the release must be created from it.
- **`.github/workflows/publish.yml`** checks the tag's format and that it is on the default branch,
  then, for every `generators/*/publish.json` in a matrix: installs, regenerates, fails if the
  tag's `dist/` differs from the regenerated one, tests, and publishes:
  - **npm:** stamps the version and repository into `dist/package.json` and publishes with trusted
    publishing (link the package to the repository and workflow on npmjs.com first); an
    already-published version is skipped.
  - **Packagist:** nothing to upload; Packagist reads the new tag through its GitHub hook (submit
    the repository on packagist.org once).
- **Dry run:** run `publish.yml` manually with a release tag; it builds and tests everything and
  publishes nothing.

## Automation

The flow is **update → pull request → merge → release**, across four workflows:

1. `update.yml` puts new data in a pull request (only `datasets/*/data.json`).
2. `generate.yml` regenerates and tests the libraries and commits them to that pull request.
3. Merging releases it: `release.yml` cuts the version and calls `publish.yml` (see Releasing).

### `update.yml`: data only

Runs weekly and on `workflow_call` (optional `datasets` input, a space-separated list of names).
It runs each `update/run.sh` as its own matrix job, checks the schema and the data against it, and
commits every changed `data.json` in one commit: `Update YYYY-MM-DD HH:MM` (UTC), with the changed
datasets listed in the body. A failed dataset does not block the others, and its data stays
unchanged. It does not touch the libraries: it calls `generate.yml` for the branch it pushed.

Where the commit goes depends on the branch the workflow runs on:

- **Default branch** (every scheduled run): it never pushes there. The commit goes onto a new
  branch `automated/data-update-YYYYMMDD-HHMM` (the run's UTC date and time, the same moment as
  the `Update YYYY-MM-DD HH:MM` title), and a pull request from it is opened. A newer update
  contains everything an older one did, so it closes the older open data-update pull requests
  ("Superseded by #N") and deletes their branches: only one is ever open. Merge it to take the data.
- **Any other branch** (a `workflow_call` from it): the commit is pushed to that branch directly.

The repository setting "Allow GitHub Actions to create and approve pull requests" must be on,
and a calling workflow must grant `contents: write` and `pull-requests: write`.

### `generate.yml`: the libraries

For every `generators/*/publish.json`, in a matrix: install, regenerate `dist/`, test. Only if
every language passes, it commits the regenerated `dist/` folders to the branch in one
`Regenerate libraries` commit (none if they are already current). It runs:

- **called by `update.yml`** for the branch it pushed. Pull requests opened with the workflow's own
  token do not trigger other workflows, so the data pull request relies on this call. Merge it once
  the `Regenerate libraries` commit is there; before that the release's dry run fails on stale
  libraries and nothing is released.
- **on pull requests** touching `datasets/`, `generators/` or `composer.json`, so a hand-made data
  or generator change gets its libraries regenerated and committed automatically. Pull requests
  from forks cannot be pushed to; there it only tests, and fails if `dist/` is out of date.

Its own commits use the workflow token, so they do not trigger workflows again (no loops). It is
also the only test workflow: there are no per-language ones. Dependabot keeps the actions and each
generator's dev dependencies up to date.
