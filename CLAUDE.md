# datasets

Reference data (countries, currencies, timezones, languages, …) as JSON keyed by standard codes,
regenerated from upstream sources by a scheduled GitHub Action.

```
datasets/<name>/
data.json generated; never edit by hand
schema.json JSON Schema 2020-12 for one entry
update/
run.sh entry point: fetch the latest sources, write ../data.json
build.py optional: the transformation, when it is more than a few lines of shell
LICENSE, NOTICE MIT for the code; the data sources and their terms
.github/workflows/ update.yml (weekly data update)
```

Keep the repository clean: no new files at its root.

**Dataset update scripts** have no unit tests; their checks are the two schema validations and
comparing the new `data.json` with the old one (below).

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

The workflow finds every `datasets/*/update/run.sh` by itself; nothing needs registering.

### Changing an existing dataset

Change `update/build.py` (or `run.sh`) and `schema.json` together, run the update, validate, and
compare the new `data.json` with the old one: unexpected differences usually mean a source changed.

## Automation

One workflow, `update.yml`: **update → pull request → merge**. It runs weekly and on
`workflow_call` (optional `datasets` input, a space-separated list of names). It runs each
`update/run.sh` as its own matrix job, checks the schema and the data against it, and commits every
changed `data.json` in one commit: `Update YYYY-MM-DD HH:MM` (UTC), with the changed datasets in the
body. A failed dataset does not block the others, and its data stays unchanged.

Where the commit goes depends on the branch the workflow runs on:

- **Default branch** (every scheduled run): it never pushes there. The commit goes onto a new
  branch `automated/data-update-YYYYMMDD-HHMM` and a pull request from it is opened. A newer update
  contains everything an older one did, so it closes the older open data-update pull requests
  ("Superseded by #N") and deletes their branches: only one is ever open. Merge it to take the data.
- **Any other branch** (a `workflow_call` from it): the commit is pushed to that branch directly.

The repository setting "Allow GitHub Actions to create and approve pull requests" must be on,
and a calling workflow must grant `contents: write` and `pull-requests: write`.
