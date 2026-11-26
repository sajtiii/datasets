# datasets

Reference data for countries, regions, subdivisions, currencies, timezones, languages, scripts and
locales, built from the official sources, kept up to date automatically, and published as typed
libraries for PHP and TypeScript.

## Libraries

```sh
composer require sajtii/datasets     # PHP 8.4+
npm install @sajtii/datasets         # Node 20+, Bun, Deno
```

```php
use Sajtii\Datasets\{Country, Currency, Locale, Timezone};

$hungary = Country::from('HU');
$hungary->name->en;                  // "Hungary"
$hungary->continent->name->en;       // "Europe"
$hungary->currencies[0]->code;       // "HUF"
count($hungary->subdivisions);       // 43
$hungary->isValidPhoneNumber('06 1 234 5678');   // true

Currency::from('HUF')->formatAmount(1234.5, Locale::from('hu-HU'));  // "1 234,50 Ft"
Timezone::from('Europe/Budapest')->currentOffset();                  // 3600 or 7200
Country::tryFrom('XX');              // null
```

```ts
import { Country, Currency, Locale, Timezone } from '@sajtii/datasets';

const hungary = Country.from('HU');
hungary.continent.name.en;           // "Europe"
Currency.from('HUF').formatAmount(1234.5, Locale.from('hu-HU'));     // "1 234,50 Ft"
Timezone.from('Asia/Calcutta').resolve().code;                       // "Asia/Kolkata"
```

Every entity has `from(code)` (throws for an unknown code), `tryFrom(code)` (returns null) and
`all()`. Relations are properties resolved when read, entities are immutable, and each dataset is
loaded only when it is first used. [`generators/README.md`](generators/README.md) documents the
API: entities, relations and helper methods.

## Datasets

The data itself is plain JSON in [`datasets/`](datasets), one folder per dataset with `data.json`
(keyed by the standard code) and `schema.json` (JSON Schema).

| Dataset | Keyed by | Entries | Source |
|---|---|---|---|
| [continents](datasets/continents) | two-letter code | 7 | UN M49, seven-continent model |
| [regions](datasets/regions) | `<continent>-<initials>` | 23 | UN M49 |
| [countries](datasets/countries) | ISO 3166-1 alpha-2 | 249 | ISO 3166 (via Debian iso-codes), UN M49, IANA, ISO 4217, Unicode CLDR, libphonenumber, flag-icons |
| [subdivisions](datasets/subdivisions) | ISO 3166-2 | 5046 | ISO 3166-2 (via Debian iso-codes) |
| [currencies](datasets/currencies) | ISO 4217 | 155 | ISO 4217 (SIX Group), Unicode CLDR |
| [timezones](datasets/timezones) | tz identifier | 554 | IANA tz database |
| [languages](datasets/languages) | ISO 639-1, else 639-3 | 7924 | ISO 639-3 (SIL), Unicode CLDR |
| [scripts](datasets/scripts) | ISO 15924 | 217 | ISO 15924 (Unicode), Unicode CLDR |
| [locales](datasets/locales) | BCP 47 | 619 | Unicode CLDR |

Each dataset's `update/run.sh` fetches the latest release of its sources and rebuilds `data.json`;
it says exactly where every field comes from.

## How it stays current

1. **Weekly**, `update.yml` reruns every dataset update and opens a pull request with the changed
   data.
2. The same run builds and tests both libraries from the new data.
3. **Merging** it builds the libraries again, releases a new version, `MAJOR.YYYYMMDD.N`, as a
   GitHub release, and publishes it to npm; Packagist reads the release tag.

Data updates never change `MAJOR`, so `^1` always gets the latest data.

## Contributing

[`CLAUDE.md`](CLAUDE.md) is the guide for working on the project: data principles, adding a
dataset, a helper or a language, tests, releasing and the workflows.

## License

The code is [MIT](LICENSE). The data comes from the sources listed in [`NOTICE`](NOTICE), which keep
their own terms.
