import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Country, Locale, Subdivision } from '../dist/lib/index.js';

test('from returns the entity', () => {
    const country = Country.from('HU');
    assert.equal(country.code, 'HU');
    assert.equal(country.name.en, 'Hungary');
});

test('the same code returns the same instance', () => {
    assert.equal(Country.from('HU'), Country.from('HU'));
    assert.equal(Country.from('HU'), Country.tryFrom('HU'));
});

test('from throws a RangeError for an unknown code', () => {
    assert.throws(() => Country.from('XX'), { name: 'RangeError', message: 'Unknown country code "XX"' });
});

test('the error names multi-word entities in lower case', () => {
    assert.throws(() => Subdivision.from('HU-XX'), { message: 'Unknown subdivision code "HU-XX"' });
});

test('tryFrom returns null for an unknown code', () => {
    assert.equal(Country.tryFrom('XX'), null);
});

test('lookups match codes exactly', () => {
    assert.equal(Country.tryFrom('hu'), null);
    assert.equal(Country.tryFrom(' HU'), null);
    assert.equal(Locale.tryFrom('hu_HU'), null);
    assert.equal(Locale.tryFrom('HU-hu'), null);
});

test('inherited object properties are not codes', () => {
    assert.equal(Country.tryFrom('constructor'), null);
    assert.equal(Country.tryFrom('__proto__'), null);
});
