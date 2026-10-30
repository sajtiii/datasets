/** One example of each kind of relation and field, on known data. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Continent, Country, Currency, Language, Locale, Region, Script, Subdivision, Timezone } from '../dist/lib/index.js';

test('many to one', () => {
    const hungary = Country.from('HU');
    assert.equal(hungary.regionCode, 'EU-EE');
    assert.equal(hungary.region, Region.from('EU-EE'));
    assert.equal(hungary.region.continent.name.en, 'Europe');
});

test('shortcut', () => {
    assert.equal(Country.from('HU').continent, Continent.from('EU'));
});

test('optional many to one', () => {
    assert.equal(Country.from('HU').locale, Locale.from('hu-HU'));
    assert.equal(Country.from('AQ').locale, null);
});

test('many to many', () => {
    const hungary = Country.from('HU');
    assert.deepEqual(hungary.currencyCodes, ['HUF']);
    assert.deepEqual(hungary.currencies, [Currency.from('HUF')]);
    assert.deepEqual(hungary.timezones, [Timezone.from('Europe/Budapest')]);
});

test('reverse of many to one', () => {
    assert.ok(Region.from('EU-EE').countries.includes(Country.from('HU')));
    assert.equal(Continent.from('EU').regions.length, 4);
    assert.ok(Country.from('HU').subdivisions.includes(Subdivision.from('HU-BU')));
});

test('reverse of many to many', () => {
    assert.ok(Currency.from('EUR').countries.includes(Country.from('DE')));
    assert.ok(Timezone.from('Europe/Budapest').countries.includes(Country.from('HU')));
});

test('self-referencing relations', () => {
    const nakhchivan = Subdivision.from('AZ-NX');
    assert.equal(Subdivision.from('AZ-BAB').parent, nakhchivan);
    assert.ok(nakhchivan.children.includes(Subdivision.from('AZ-BAB')));
    assert.equal(nakhchivan.parent, null);

    const kolkata = Timezone.from('Asia/Kolkata');
    assert.equal(Timezone.from('Asia/Calcutta').canonical, kolkata);
    assert.equal(kolkata.canonical, null);
    assert.ok(kolkata.aliases.includes(Timezone.from('Asia/Calcutta')));
});

test('locale relations', () => {
    const locale = Locale.from('sr-Latn-RS');
    assert.equal(locale.language, Language.from('sr'));
    assert.equal(locale.script, Script.from('Latn'));
    assert.equal(locale.country, Country.from('RS'));
    assert.ok(Language.from('sr').locales.includes(locale));
});

test('optional relation on language', () => {
    assert.equal(Language.from('hu').script, Script.from('Latn'));
    assert.ok(Script.from('Latn').languages.includes(Language.from('hu')));
});

test('value types, unions and maps', () => {
    const hungary = Country.from('HU');
    assert.equal(hungary.units.system, 'metric');
    assert.equal(hungary.flag.emoji, '🇭🇺');
    assert.ok(hungary.flag.svg?.startsWith('<svg'));
    assert.equal(Country.from('CH').name.native['de'], 'Schweiz');
    assert.equal(Locale.from('hu-HU').date.is24Hour, true);
});

test('nullable union and optional value object', () => {
    assert.equal(Script.from('Arab').direction, 'rtl');
    assert.equal(Script.from('Brai').direction, null);
    assert.equal(Timezone.from('Europe/Budapest').dst?.starts.month, 3);
    assert.equal(Timezone.from('Asia/Kolkata').dst, null);
});
