# PHP generator

Follows the shared contract in [`../README.md`](../README.md). This file only covers what is
specific to PHP.

## Running it

```sh
generators/php/generate/run.sh
```

`generate.php` reads `../model.json` and every `datasets/*/schema.json` and `data.json` and writes
`src/` and `data/`; `run.sh` then replaces `dist/` with them. `dist/` is the library of the
Composer package `sajtii/datasets` (namespace `Sajtii\Datasets`, PHP 8.4+ for property hooks); it
is not committed, only added to each release's tag (see below).

```
generate/
  run.sh                     entry point; an optional argument writes somewhere other than dist/
  generate.php               the generator
helpers/                     hand-written helper traits, copied into dist/src/Helpers/
composer.json                dev tooling only (PHPUnit), not the published package
publish.json                 how the publish workflow builds, tests and releases this language
tests/                       PHPUnit tests of the generated library
dist/
  src/Country.php            one final class per entity
  src/Country/Name.php       value classes and enums of that entity, named after their JSON path
  src/Country/UnitsSystem.php
  src/Internal/Data.php      lazy loading, entity cache and reverse indexes
  data/countries.php         the dataset as a PHP array, loaded on first use (opcache-friendly)
```

## Helpers

The helpers in the shared guide are hand-written, one trait per entity in `helpers/`
(`TimezoneHelpers.php` for Timezone), plus internal classes they share (`NumberFormat.php`). The
generator copies every file in `helpers/` into `dist/src/Helpers/` and adds `use
Helpers\TimezoneHelpers;` to the entity. It refuses to generate if `model.json` lists a helper for
an entity whose trait does not define it.

- Moments are `?\DateTimeInterface $at = null`, meaning now; amounts are `int|float`.
- `all()` is generated in every entity, not hand-written.
- Edit the files in `helpers/`, never their copies in `dist/`.

## The package

Packagist only reads packages whose `composer.json` is at a repository's root, so the published
package is this repository itself:

- **`/composer.json`** at the repository root defines `sajtii/datasets` and autoloads
  `generators/php/dist/src/`. The generator does not write it; change it by hand, and `PackageTest`
  checks that it still points at the generated library.
- **`/.gitattributes`** marks everything except `composer.json`, `LICENSE`, `NOTICE` and
  `generators/php/dist/` as `export-ignore`. Composer installs from the tag's archive, which leaves
  those paths out, so users download only the library and its data.
- **Releases** come from the repository's tags. Each release tag points at a commit on top of the
  released default-branch commit that adds the built `dist/`, so the tag's archive contains the
  library although the branch does not. Packagist picks the tag up through its GitHub hook, so the
  publish workflow uploads nothing for PHP; its PHP job only runs the tests on the tag.
- The archive rules also apply to the "Source code" zips GitHub attaches to releases, which
  therefore contain only the PHP package; clone the repository for the full source.

## Testing

```sh
cd generators/php
composer install
vendor/bin/phpunit
```

The suite covers everything the shared guide lists. Tests load the library straight from `dist/`
(the dev `composer.json` maps the namespace there), so run `generate/run.sh` first.
`DatasetIntegrityTest` reads `../model.json`, so new datasets and relations need no new
integrity test, but new fields and relations still get a known-value case in `RelationTest`.

## Naming

- Entities are final classes in PascalCase: `Country`, `Subdivision`.
- Properties (data and relations) and methods are camelCase: `$firstDayOfWeek`, `$regionCode`,
  `$currencyCodes`.
- `date.24hour` becomes `$is24Hour`.
- Value classes and enums live in a namespace named after their entity, with a name built from
  their JSON path: `countries.phone.prefixes` → `Country\PhonePrefixes`.
- Schema enums become backed enums (`enum UnitsSystem: string { case Metric = 'metric'; … }`), so
  the backing values stay identical to the JSON. Case names are the value in PascalCase.

## Lookups

```php
public static function from(string $code): Country;      // throws \ValueError: Unknown country code "XX"
public static function tryFrom(string $code): ?Country;
```

These mirror `BackedEnum::from()` and `tryFrom()`: same names, same `\ValueError`, same `null`.

## Relations

Relations are virtual properties with a `get` hook (PHP 8.4), resolved each time they are read and
impossible to assign:

```php
public Region $region {
    get => Region::from($this->regionCode);
}

public ?Locale $locale {
    get => $this->localeCode === null ? null : Locale::from($this->localeCode);
}

/** @var list<Currency> */
public array $currencies {
    get => array_map(Currency::from(...), $this->currencyCodes);
}
```

- Optional relations are nullable types; list relations are `list<T>` arrays, typed with `@var`.
- Reading a relation is cheap: `from` returns cached instances and reverse indexes are built once.
- A `readonly` class cannot have hooked properties, so entities are `final` classes whose data
  properties are each `readonly`; value classes are `final readonly`. Constructors are private, so
  entities only come from `from` / `tryFrom` and the same code always returns the same instance.
