/**
 * Every entity of every dataset, and every relation in model.json, so new datasets and relations
 * are covered without editing this test.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { camel, codes, entityClass, model, targets } from './model.ts';

describe('every entity loads', () => {
    for (const dataset of Object.keys(model.entities)) {
        test(dataset, () => {
            const all = codes(dataset);
            assert.ok(all.length > 0);
            for (const code of all) {
                assert.equal(entityClass(dataset).from(code).code, code);
            }
        });
    }
});

describe('every relation resolves', () => {
    const relations = [
        ...model.relations.map((r) => ({ from: r.from, property: r.property, label: '' })),
        ...model.reverse.map((r) => ({ from: r.on, property: r.property, label: ' (reverse)' })),
        ...model.shortcuts.map((s) => ({ from: s.on, property: s.property, label: ' (shortcut)' })),
    ];
    for (const { from, property, label } of relations) {
        test(`${from}.${property}${label}`, () => {
            const name = camel(property);
            let resolved = 0;
            for (const code of codes(from)) {
                for (const target of targets(entityClass(from).from(code)[name])) {
                    assert.equal(typeof target.code, 'string', `${code}.${name}`);
                    resolved++;
                }
            }
            assert.ok(resolved > 0, `no ${from} has any ${name}`);
        });
    }
});

describe('reverse relations mirror forward ones', () => {
    for (const reverse of model.reverse) {
        const forward = model.relations.find((r) => r.from === reverse.from && r.field === reverse.field);
        if (!forward) {
            continue;
        }
        test(`${forward.from}.${forward.property} <-> ${reverse.on}.${reverse.property}`, () => {
            const expected = new Map<string, string[]>();
            for (const code of codes(forward.from)) {
                for (const target of targets(entityClass(forward.from).from(code)[camel(forward.property)])) {
                    expected.set(target.code, [...(expected.get(target.code) ?? []), code]);
                }
            }
            for (const code of codes(reverse.on)) {
                const actual = targets(entityClass(reverse.on).from(code)[camel(reverse.property)]).map((e) => e.code).sort();
                assert.deepEqual(actual, (expected.get(code) ?? []).sort(), `${reverse.on} ${code}.${reverse.property}`);
            }
        });
    }
});
