# Generators

Each subfolder generates a library from the datasets in `../datasets/`. This guide is the contract
they all follow, so every library exposes the same entities, lookups and relations. How each part
is spelled in a given language (names, error types, null) is defined in that language's folder.

## Input

Every dataset is a folder in `datasets/` containing `data.json` and `schema.json`.

- `data.json` is one JSON object keyed by the entity's code. Its first key is `"$schema"`, which is
  **not** an entity and must be skipped.
- `schema.json` (JSON Schema 2020-12) describes one entry: field names, types, which fields are
  nullable, enums and descriptions. Generate types from it rather than from samples of the data.

[`model.json`](model.json) is the machine-readable form of this guide: entity names, forward
relations (with `code_field`, the property that keeps the raw code), reverse relations, shortcuts
and the helpers each entity has.
Generators read it instead of hard-coding the tables below, and it must change together with them.

## Entities

One entity per dataset, named in the singular. The dataset key is exposed as `code`; every other
field mirrors the JSON.

| Dataset | Entity | Key (`code`) | Example | Entries |
|---|---|---|---|---|
| `continents` | Continent | two-letter code | `EU` | 7 |
| `regions` | Region | `<continent>-<initials>` | `EU-EE` | 23 |
| `countries` | Country | ISO 3166-1 alpha-2 | `HU` | 249 |
| `subdivisions` | Subdivision | ISO 3166-2 | `HU-BU` | 5046 |
| `currencies` | Currency | ISO 4217 | `HUF` | 155 |
| `timezones` | Timezone | tz identifier | `Europe/Budapest` | 554 |
| `languages` | Language | ISO 639-1, else 639-3 | `hu`, `yue` | 7924 |
| `scripts` | Script | ISO 15924 | `Latn` | 217 |
| `locales` | Locale | BCP 47 | `hu-HU`, `sr-Latn-RS` | 619 |

Rules for fields:

- **Naming** follows the language's convention. JSON names that are not valid identifiers
  (`date.24hour`) are renamed; the language guide says to what.
- **Nested objects** (`name`, `iso`, `phone`, `date.format`, …) become small read-only value types,
  not loose maps. The exceptions are objects with dynamic keys, such as `countries.name.native`
  (keyed by language tag), which stay maps.
- **Enums** in the schema (`units.system`, `direction`, `languages.type`, …) become the language's
  closed set of values (an enum or equivalent), not free strings.
- **Nullability** follows the schema exactly; never replace a missing value with a default.
- **Immutability:** entities and value types are read-only. A lookup for the same code returns an
  equal entity every time.

## Lookups: `from` and `tryFrom`

Every entity has two static lookups. Both take the code exactly as it appears as a key in
`data.json` and match it case-sensitively, without trimming or normalising (`hu-HU` exists,
`hu_HU` and `HU-hu` do not).

- **`from(code)`** returns the entity, or **fails** with the language's error for an invalid
  argument if the code is unknown. The message names the entity and the code:
  `Unknown country code "XX"`.
- **`tryFrom(code)`** returns the entity, or the language's **empty value** (null, None, …) if the
  code is unknown. It never fails.

Where `from` or `tryFrom` is not a valid or idiomatic name in a language, its guide defines the
equivalent.

## Relations

Relations are **read-only properties resolved lazily**: reading `country.region` looks up the Region
at that moment, never when the Country is created, so a related dataset is only loaded when a
relation into it is first read. Use the language's computed or lazy property feature; the language
guide says which. A relation that holds a code resolves it with `from`. Every reference is expected
to exist, so a failure there is a bug in the data, not something callers should handle.

### Forward (the field holds the code)

| From | Field | To | Cardinality | Property |
|---|---|---|---|---|
| Region | `continent` | Continent | many → one | `continent`: Continent |
| Country | `region` | Region | many → one | `region`: Region |
| Country | `locale` | Locale | many → one, optional | `locale`: Locale or empty |
| Country | `currencies[]` | Currency | many ↔ many | `currencies`: list of Currency |
| Country | `timezones[]` | Timezone | many ↔ many | `timezones`: list of Timezone |
| Subdivision | `country` | Country | many → one | `country`: Country |
| Subdivision | `parent` | Subdivision | many → one, optional | `parent`: Subdivision or empty |
| Locale | `language` | Language | many → one | `language`: Language |
| Locale | `script` | Script | many → one | `script`: Script |
| Locale | `country` | Country | many → one | `country`: Country |
| Language | `script` | Script | many → one, optional | `script`: Script or empty |
| Timezone | `link` | Timezone | many → one, optional | `canonical`: Timezone or empty |

Notes:

- **Raw codes:** the relation property takes the field's name, so the code it holds moves to a
  property with a `Code` suffix: `regionCode`, and `currencyCodes`, `timezoneCodes` for lists
  (spelled in the language's convention). `model.json` gives each one as `code_field`.
- **`canonical`** is named for what it holds, because the field is `link`, which stays as it is.
  It is empty for canonical zones.
- **Shortcut:** a Country's `continent` is its `region.continent`. A region's code also starts with
  its continent's code (`EU-EE` → `EU`), but resolve through the relation, not by slicing.

### Reverse (found by searching the other dataset)

| Property | Value | Matches |
|---|---|---|
| Continent `regions` | list of Region | regions whose `continent` is this code |
| Region `countries` | list of Country | countries whose `region` is this code |
| Country `subdivisions` | list of Subdivision | subdivisions whose `country` is this code |
| Country `locales` | list of Locale | locales whose `country` is this code |
| Subdivision `children` | list of Subdivision | subdivisions whose `parent` is this code |
| Currency `countries` | list of Country | countries listing this code in `currencies` |
| Timezone `countries` | list of Country | countries listing this code in `timezones` |
| Timezone `aliases` | list of Timezone | timezones whose `link` is this code |
| Language `locales` | list of Locale | locales whose `language` is this code |
| Script `languages` | list of Language | languages whose `script` is this code |
| Script `locales` | list of Locale | locales whose `script` is this code |

Reverse relations scan a whole dataset, so build each index once on first use and cache it.

### Not relations

- **`countries.name.native`** is keyed by language tag, and a tag can include a script (`zh-Hant`).
  The language is the part before the first `-` and the script the part after. Expose the map as is;
  resolving a tag to a Language or Script is up to the caller.
- **`currencies.format`** uses `{amount}` and `{symbol}` placeholders, where `{symbol}` means
  `symbols.local`. Formatting the amount itself (separators, decimals) needs a Locale and the
  currency's `decimals`, so a formatter belongs in a helper, not in either entity.
- **`locales.date.format`** holds ICU / CLDR date patterns, not `strftime`-style patterns.

## Helpers

Besides the data and its relations, entities have helper methods. Except for `all`, they are
hand-written per language (not generated from the schemas), and `model.json` lists them under
`helpers` so the tests can check that every language has every one. Names are given in
`snake_case` here; each language spells them its own way. A moment in time is the language's
standard date-time type; where it is optional, it defaults to now.

### Every entity

- **`all()`** (static, generated): every entity of the dataset, in code order.

### Timezone

All of these use the zone's own data: `offset` and the yearly `dst` rule. That gives every language
the same answer, independent of the host's tz database, but it follows the **regular** rule only:
one-off exceptions in the tz database (a country postponing its switch for a year) are not seen.

- **`offset_at(moment?)`**: the UTC offset in seconds at that moment: `dst.offset` during DST,
  otherwise `offset`.
- **`current_offset()`**: `offset_at(now)`.
- **`is_dst_at(moment?)`**: whether DST is in effect. Always false without `dst`. Otherwise, for
  the year of the moment in the zone's standard time:
  - a rule's date is the `week`-th `weekday` of `month` (week 5 = the last), and its instant is that
    date's local midnight plus `time` seconds, converted to UTC with the offset in use just before
    the switch: `offset` for `starts`, `dst.offset` for `ends`;
  - if `starts` falls before `ends` that year (northern hemisphere), DST is `starts <= moment < ends`;
    otherwise (southern hemisphere) it is `moment >= starts` or `moment < ends`.
- **`is_currently_in_dst()`**: `is_dst_at(now)`.
- **`observes_dst()`**: whether `dst` is present.
- **`format_offset(seconds?)`**: an offset as `±HH:MM`, by default the standard `offset`:
  `+05:30`, `-03:30`, `+00:00`.
- **`resolve()`**: `canonical`, or the zone itself if it is canonical.

### Currency

- **`to_minor_units(amount)`**: the amount as an integer in minor units, rounded half away from
  zero to `decimals`: 12.5 HUF → 1250, 1234.5 JPY → 1235.
- **`from_minor_units(minor)`**: back to a number: 1250 HUF → 12.5.
- **`format_amount(amount, locale?)`**: the amount rounded like `to_minor_units`, always shown with
  `decimals` fraction digits and grouped in threes, with the locale's `number.format` separators
  (`.` and `,` without a locale), put into the `format` template with `symbols.local`. A negative
  amount gets a leading `-` before the whole result. HUF 1234.5 in `hu-HU`: `1 234,50 Ft`.

### Locale

- **`format_number(value, fraction_digits?)`**: the number with the locale's separators, grouped in
  threes. With `fraction_digits`, rounded half away from zero to exactly that many; without, the
  shortest form that represents the value (`1234.5`, `1234`). A negative value gets a leading `-`.
  Only three-digit grouping is supported, so locales that group differently (Indian `12,34,567`)
  get the three-digit form.
- **`is_right_to_left()`**: whether the locale's script is written right to left.

### Language, Script

- **`is_right_to_left()`**: whether the script (a language's default script) is written right to
  left; false where the direction or the script is unknown.

### Country

- **`is_valid_phone_number(number)`**: whether the number is a valid number of this country.
  Spaces and punctuation are ignored. A number starting with `+` must continue with the country's
  calling code; otherwise it may start with the international prefix and the calling code, with
  the national prefix, or with neither. What remains must have one of `phone.lengths` and match
  `phone.pattern` completely. False for countries without a pattern.

## Tests

Every generator ships a test suite for the library it generates, run by CI on every push that
changes data or generators and before every release (its `publish.json` `test` command). It must
cover:

- **Lookups:** `from` and `tryFrom` for known and unknown codes, the error message, exact matching
  (no case folding or trimming), and that the same code returns the same instance.
- **Each kind of relation** on known data: many → one, optional, list, reverse, self-referencing
  (`parent` / `children`, `canonical` / `aliases`) and the shortcut, plus value types, enums,
  nullable enums, optional objects and maps.
- **Immutability:** data fields, relation properties and value types cannot be assigned, and
  entities cannot be constructed directly.
- **Lazy loading:** a lookup loads only its own dataset; a relation loads its target when read.
- **Integrity, driven by `model.json`**, so new datasets and relations are covered without editing
  the test: every entity of every dataset loads under the language's strictest type checks, every
  relation resolves, and every reverse relation lists exactly the entities whose forward relation
  points at it.
- **Helpers:** every entity has every helper `model.json` lists for it, and each helper gives
  known results, including its edge cases (DST switch instants in both hemispheres, rounding,
  negative amounts, national and international phone numbers).

The integrity tests cannot tell a wrong but valid code from the right one, which is why the
relation tests check known values.

## Releases

All languages are released together, under one version, as a GitHub release made automatically
when the default branch changes; see `CLAUDE.md`. Each language has `generate/run.sh`, which builds
its publishable package in `dist/` (never committed), copying any static files from
`generate/files/`. Every package ships the project's `LICENSE` (MIT) and `NOTICE`,
which lists the data sources and their terms. Each language folder has a `publish.json` telling the
publish workflow how to build, test and publish it.

## Loading data

How the JSON reaches the runtime is up to each generator (bundled, embedded as code, or read from
disk), with two constraints:

- **Load lazily per dataset.** Looking up a currency must not load the 7924 languages or the
  countries file.
- **Countries is about 1.9 MB** because each entry embeds its flag SVG (`flag.svg`). Generators may
  load SVGs separately from the rest of a country, but the public API stays the `flag.svg` field.
