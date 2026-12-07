# datasets

Reference data for countries, regions, subdivisions, currencies, timezones, languages, scripts and
locales, built from the official sources and kept up to date automatically, as plain JSON.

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

**Weekly**, `update.yml` reruns every dataset update and opens a pull request with the changed
data. Merge it to take the data.

## Contributing

[`CLAUDE.md`](CLAUDE.md) is the guide for working on the project: data principles, adding a
dataset, and the workflow.

## License

The code is [MIT](LICENSE). The data comes from the sources listed in [`NOTICE`](NOTICE), which keep
their own terms.
