/**
 * Immutability is checked twice: the @ts-expect-error lines make `tsc` fail if the types ever
 * allow the assignment, and the assertions check that frozen objects reject it at runtime.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Country, Region } from '../dist/lib/index.js';

test('data fields cannot be assigned', () => {
    const hungary = Country.from('HU');
    assert.throws(() => {
        // @ts-expect-error data fields are readonly
        hungary.regionCode = 'EU-WE';
    }, TypeError);
});

test('relation properties cannot be assigned', () => {
    const hungary = Country.from('HU');
    assert.throws(() => {
        // @ts-expect-error relations are getters without setters
        hungary.region = Region.from('EU-WE');
    }, TypeError);
});

test('value objects and lists cannot be changed', () => {
    const hungary = Country.from('HU');
    assert.throws(() => {
        // @ts-expect-error value object fields are readonly
        hungary.name.en = 'Changed';
    }, TypeError);
    assert.throws(() => {
        // @ts-expect-error lists are readonly arrays
        hungary.currencyCodes.push('EUR');
    }, TypeError);
});

test('entities cannot be constructed directly', () => {
    const construct = () => {
        // @ts-expect-error the constructor is private
        new Country();
    };
    assert.equal(typeof construct, 'function');
});
