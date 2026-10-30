# Python generator

Follows the shared contract in [`../README.md`](../README.md). This file only covers what is
specific to Python.

## Naming

- Entities are classes in PascalCase: `Country`, `Subdivision`.
- Attributes, relation properties and methods are snake_case: `first_day_of_week`, `region_code`,
  `currency_codes`.
- `date.24hour` becomes `is_24_hour`.
- Schema enums become `str` enums (`class UnitSystem(StrEnum): METRIC = 'metric'`), so values stay
  identical to the JSON.

## Lookups

`from` is a reserved word, so `Country.from(...)` is a syntax error. Following PEP 8's trailing
underscore for keyword clashes:

```python
@classmethod
def from_(cls, code: str) -> Country: ...           # raises ValueError: Unknown country code "XX"

@classmethod
def try_from(cls, code: str) -> Country | None: ...
```

`ValueError` matches what `Enum` raises for an unknown value. The empty value is `None`.

## Helpers

`all()` is a generated classmethod returning a tuple. The hand-written helpers in the shared guide
are named in snake_case (`offset_at`, `format_amount`); moments are `datetime` (timezone-aware,
`None` meaning now).

## Relations

Relations are `@property` members, so they are resolved when read and cannot be assigned:

```python
@property
def region(self) -> Region:
    return Region.from_(self.region_code)

@property
def locale(self) -> Locale | None:
    return None if self.locale_code is None else Locale.from_(self.locale_code)
```

- Optional relations are `T | None`; list relations are `tuple[T, ...]`, so callers cannot mutate
  shared results.
- Entities and value types are frozen dataclasses. `functools.cached_property` does not work on
  frozen dataclasses (it writes to the instance), so use plain `@property`; lookups are cached
  anyway.
