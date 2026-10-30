/** Known results for every helper, including their edge cases. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as lib from '../dist/lib/index.js';
import { Continent, Country, Currency, Language, Locale, Script, Timezone } from '../dist/lib/index.js';
import { camel, codes, model } from './model.ts';

const NBSP = ' ';

describe('every entity has every helper in the model', () => {
    for (const [dataset, entity] of Object.entries(model.entities)) {
        test(dataset, () => {
            const cls = (lib as unknown as Record<string, { all: unknown; prototype: Record<string, unknown> }>)[entity];
            assert.equal(typeof cls.all, 'function', `${entity}.all()`);
            for (const helper of model.helpers[dataset] ?? []) {
                assert.equal(typeof cls.prototype[camel(helper)], 'function', `${entity}.${camel(helper)}()`);
            }
        });
    }
});

test('all returns every entity in code order', () => {
    const countries = Country.all();
    assert.equal(countries.length, codes('countries').length);
    assert.equal(countries[0], Country.from('AD'));
    assert.deepEqual(Continent.all().map((c) => c.code), ['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA']);
});

describe('offsetAt and isDstAt', () => {
    const cases: [string, string, string, number][] = [
        // EU: last Sunday of March / October at 01:00 UTC
        ['Budapest winter', 'Europe/Budapest', '2026-01-15T12:00:00Z', 3600],
        ['Budapest before spring switch', 'Europe/Budapest', '2026-03-29T00:59:59Z', 3600],
        ['Budapest at spring switch', 'Europe/Budapest', '2026-03-29T01:00:00Z', 7200],
        ['Budapest before autumn switch', 'Europe/Budapest', '2026-10-25T00:59:59Z', 7200],
        ['Budapest at autumn switch', 'Europe/Budapest', '2026-10-25T01:00:00Z', 3600],
        // southern hemisphere: DST from the first Sunday of October to the first Sunday of April
        ['Sydney summer', 'Australia/Sydney', '2026-01-15T00:00:00Z', 39600],
        ['Sydney before DST ends', 'Australia/Sydney', '2026-04-04T15:59:59Z', 39600],
        ['Sydney when DST ends', 'Australia/Sydney', '2026-04-04T16:00:00Z', 36000],
        ['Sydney before DST starts', 'Australia/Sydney', '2026-10-03T15:59:59Z', 36000],
        ['Sydney when DST starts', 'Australia/Sydney', '2026-10-03T16:00:00Z', 39600],
        // US: second Sunday of March 02:00 EST, first Sunday of November 02:00 EDT
        ['New York before DST', 'America/New_York', '2026-03-08T06:59:59Z', -18000],
        ['New York at DST', 'America/New_York', '2026-03-08T07:00:00Z', -14400],
        ['New York before DST ends', 'America/New_York', '2026-11-01T05:59:59Z', -14400],
        ['New York when DST ends', 'America/New_York', '2026-11-01T06:00:00Z', -18000],
        // a rule time past midnight: the Thursday before the last Sunday at 26:00
        ['Jerusalem before DST', 'Asia/Jerusalem', '2026-03-26T23:59:59Z', 7200],
        ['Jerusalem at DST', 'Asia/Jerusalem', '2026-03-27T00:00:00Z', 10800],
        ['Kolkata never changes', 'Asia/Kolkata', '2026-07-01T00:00:00Z', 19800],
    ];
    for (const [name, zone, moment, offset] of cases) {
        test(name, () => {
            const timezone = Timezone.from(zone);
            assert.equal(timezone.offsetAt(new Date(moment)), offset);
            assert.equal(timezone.isDstAt(new Date(moment)), offset !== timezone.offset);
        });
    }
});

test('current helpers use now', () => {
    const budapest = Timezone.from('Europe/Budapest');
    assert.equal(budapest.currentOffset(), budapest.offsetAt(new Date()));
    assert.equal(budapest.isCurrentlyInDst(), budapest.isDstAt(new Date()));
});

test('observesDst', () => {
    assert.equal(Timezone.from('Europe/Budapest').observesDst(), true);
    assert.equal(Timezone.from('Asia/Kolkata').observesDst(), false);
    assert.equal(Timezone.from('Asia/Kolkata').isDstAt(new Date('2026-07-01T00:00:00Z')), false);
});

test('formatOffset', () => {
    assert.equal(Timezone.from('Asia/Kathmandu').formatOffset(), '+05:45');
    assert.equal(Timezone.from('America/St_Johns').formatOffset(), '-03:30');
    assert.equal(Timezone.from('Pacific/Honolulu').formatOffset(), '-10:00');
    assert.equal(Timezone.from('UTC').formatOffset(), '+00:00');
    assert.equal(Timezone.from('Europe/Budapest').formatOffset(7200), '+02:00');
});

test('resolve', () => {
    const kolkata = Timezone.from('Asia/Kolkata');
    assert.equal(Timezone.from('Asia/Calcutta').resolve(), kolkata);
    assert.equal(kolkata.resolve(), kolkata);
});

test('minor units', () => {
    assert.equal(Currency.from('HUF').toMinorUnits(12.5), 1250);
    assert.equal(Currency.from('JPY').toMinorUnits(1234.5), 1235);
    assert.equal(Currency.from('JPY').toMinorUnits(-1234.5), -1235);
    assert.equal(Currency.from('BHD').toMinorUnits(1.5), 1500);
    assert.equal(Currency.from('HUF').fromMinorUnits(1250), 12.5);
    assert.equal(Currency.from('JPY').fromMinorUnits(1235), 1235);
});

test('formatAmount', () => {
    assert.equal(Currency.from('HUF').formatAmount(1234.5, Locale.from('hu-HU')), `1${NBSP}234,50 Ft`);
    assert.equal(Currency.from('EUR').formatAmount(0.5, Locale.from('de-DE')), '0,50 €');
    assert.equal(Currency.from('USD').formatAmount(-1234.567, Locale.from('en-US')), '-$1,234.57');
    assert.equal(Currency.from('JPY').formatAmount(1234.5), '￥1,235');
    assert.equal(Currency.from('BHD').formatAmount(1.5), '1.500 د.ب.');
});

test('formatNumber', () => {
    const hu = Locale.from('hu-HU');
    const en = Locale.from('en-US');
    assert.equal(hu.formatNumber(1234567.891), `1${NBSP}234${NBSP}567,891`);
    assert.equal(hu.formatNumber(1234567.891, 2), `1${NBSP}234${NBSP}567,89`);
    assert.equal(en.formatNumber(-1234.5), '-1,234.5');
    assert.equal(en.formatNumber(1234), '1,234');
    assert.equal(en.formatNumber(999), '999');
    assert.equal(en.formatNumber(1000), '1,000');
    assert.equal(en.formatNumber(0.5, 0), '1');
    assert.equal(en.formatNumber(-0.4, 0), '0');
    assert.equal(en.formatNumber(2.5, 2), '2.50');
});

test('right to left', () => {
    assert.equal(Locale.from('ar-EG').isRightToLeft(), true);
    assert.equal(Locale.from('hu-HU').isRightToLeft(), false);
    assert.equal(Script.from('Arab').isRightToLeft(), true);
    assert.equal(Script.from('Latn').isRightToLeft(), false);
    assert.equal(Script.from('Brai').isRightToLeft(), false);
    assert.equal(Language.from('ar').isRightToLeft(), true);
    assert.equal(Language.from('hu').isRightToLeft(), false);
    const withoutScript = Language.all().find((l) => l.scriptCode === null);
    assert.ok(withoutScript);
    assert.equal(withoutScript.isRightToLeft(), false);
});

describe('isValidPhoneNumber', () => {
    const cases: [string, string, string, boolean][] = [
        ['international', 'HU', '+36 1 234 5678', true],
        ['with national prefix', 'HU', '06 1 234 5678', true],
        ['with international prefix', 'HU', '0036 1 234 5678', true],
        ['national without prefix', 'HU', '1 234 5678', true],
        ['too short', 'HU', '+36 1 234', false],
        ['another country', 'HU', '+44 1 234 5678', false],
        ['punctuation', 'US', '(212) 555-0123', true],
        ['US international', 'US', '+1 212 555 0123', true],
        ['US international prefix', 'US', '011 1 212 555 0123', true],
        ['no numbering plan', 'AQ', '+672 12 345', false],
    ];
    for (const [name, country, number, valid] of cases) {
        test(name, () => assert.equal(Country.from(country).isValidPhoneNumber(number), valid));
    }
});
