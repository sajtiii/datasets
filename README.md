# datasets

Reference data for countries, currencies, time zones, locales and friends, as plain JSON keyed by
the standard code. Every file is generated; edit `build/build.py`, not the JSON.

| File | Keyed by | Entries | Main source |
|---|---|---|---|
| `countries.json` | ISO 3166-1 alpha-2 | 249 | Wikipedia ISO 3166 list, CLDR |
| `subdivisions.json` | ISO 3166-2 | 5046 | Debian iso-codes |
| `continents.json` | continent code | 7 | CLDR territory containment |
| `regions.json` | `<continent>-<initials>` | 23 | CLDR territory containment |
| `currencies.json` | ISO 4217 | 154 | Wikipedia circulating currencies, CLDR |
| `timezones.json` | tz identifier | 554 | Wikipedia tz list |
| `locales.json` | BCP 47 | 696 | CLDR |
| `languages.json` | CLDR language code | 314 | CLDR |
| `scripts.json` | ISO 15924 | 173 | CLDR |

Each file starts with a `"$schema"` key pointing at `schemas/<name>.schema.json`; editors pick it up
for validation and completion. **Consumers must skip that key when iterating.**

## Rebuilding

```sh
./build/fetch.sh                      # downloads sources into build/sources/ (gitignored)
python3 -I build/build.py             # regenerates every *.json
pip install -r build/requirements.txt
python3 -I build/validate.py          # schemas + cross-file references
```

Source versions are pinned at the top of `build/fetch.sh` (CLDR 47, libphonenumber-js 1.11.12).
The Wikipedia pages and `zone.tab` are unpinned and change over time.

Hand corrections (symbols Wikipedia only has as images, Bulgaria's euro, Paraguay's locale, …) are
the `*_FIX` dicts in `build/build.py`, each next to the generator that uses it, with a comment
saying why.

## Notes per file

**countries** — `name.en` is CLDR's short name with `&`→`and` and `St.`→`Saint`; `name.official`
is the ISO short name. `name.native` is keyed by language tag and has one entry per official
language (CLDR's "official" and "de facto official"). `locale` is CLDR's default language for the
country when that language is official, otherwise the most spoken official language.
`units` holds the measurement system, paper size and temperature unit (CLDR, per
country, so every locale of a country shares them). `phone` comes from libphonenumber.
`prefixes.country` is the calling code (`+36`), `prefixes.international` is what you dial from the
country before a foreign number (`00`), `prefixes.national` is the trunk prefix before a domestic
number (`06`). `pattern` is a regex for the national number without any prefix and `lengths` are
the possible digit counts. Countries sharing a calling code (`+1`, `+7`, `+44`) each list it. `region` is a code from
`regions.json` (`EU-EE`); its first two letters are the continent. `timezones` comes from tzdb's `zone.tab`, which keeps one zone name per
country (`Europe/Oslo`) where the newer `zone1970.tab` merges countries (`Europe/Berlin`); those
names are aliases in `timezones.json`.

**currencies** — `symbol` is the local short form and is ambiguous across currencies (29 dollars
share `$`); `symbol_intl` is CLDR's unambiguous form (`CA$`, `A$`, or just the ISO code).
`format` is a display default with `{amount}` and `{symbol}` placeholders; symbol placement really
depends on the locale, not the currency. The amount's separators come from `locales.json`.
Wikipedia's list is circulating currencies only, so retired codes are absent.

**timezones** — `offset` is standard time, `dst_offset` is daylight time; both in seconds, both the
same where DST is not observed. Aliases carry a `link` to their canonical zone. tzdb's bare legacy
names (`Cuba`, `PRC`, `GMT+0`, `Factory`, …) are dropped; `UTC` is kept.

**locales** — only locales with a country are included (`hu`, `es-419` are not). Keys use the
shortest tag: the script appears only when it is not the default for that language in that
country (`sr-RS` is Cyrillic, `sr-Latn-RS` is Latin, `zh-TW` is Traditional). `common` marks
CLDR's "modern" coverage level and is the sensible filter for a language picker. Date patterns use
CLDR/ICU syntax (`y. MM. dd.`, `h:mm a`), which ICU, `Intl`, date-fns, Luxon and Day.js understand
and `strftime`/PHP `date()` do not. Gregorian calendar only.

**languages** — every language that has CLDR locale data, keyed the way CLDR and `locales.json`
key them (ISO 639-1 two-letter code where one exists, otherwise 639-3). `native` falls back to the
English name for the ~60 languages CLDR has no self-name for.

**continents, regions, countries, subdivisions** — four levels, each in its own file and each
pointing at its parent with one key, like tables in a relational database: `regions.continent`,
`countries.region`, `subdivisions.country`.

Continents use the seven-continent model, keyed `AF`, `AN`, `AS`, `EU`, `NA`, `OC`, `SA`.
Regions are the UN M49 subregions; keys are the continent code plus the initials of the M49 name
(`EU-SE` Southern Europe, `AF-WA` Western Africa). South-eastern Asia is `AS-SE` because `AS-SA`
is Southern Asia, and the Caribbean is `NA-CB` because `NA-CA` is Central America. Both files carry
the UN number in `m49`. North America is M49's `003` (Northern America, Central America,
Caribbean). South America and Antarctica have no M49 subregions, so each gets one region with the
continent's own code (`SA-SA`, `AN-AN`).

**subdivisions** — names are as published by ISO, which for many countries means a romanised local
name rather than an English one. 49 small territories have no ISO 3166-2 entries.
