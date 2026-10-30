/** node --test runs each test file in its own process, so nothing is loaded before this starts. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { Country, Currency } from '../dist/lib/index.js';

const loadedDatasets = (): string[] =>
    Object.keys(createRequire(import.meta.url).cache)
        .filter((path) => path.includes('/dist/data/'))
        .map((path) => path.slice(path.lastIndexOf('/') + 1))
        .sort();

test('datasets load only when used', () => {
    assert.deepEqual(loadedDatasets(), []);

    Currency.from('HUF');
    assert.deepEqual(loadedDatasets(), ['currencies.json']);

    const hungary = Country.from('HU');
    assert.deepEqual(loadedDatasets(), ['countries.json', 'currencies.json']);

    hungary.region;
    assert.deepEqual(loadedDatasets(), ['countries.json', 'currencies.json', 'regions.json']);
});
