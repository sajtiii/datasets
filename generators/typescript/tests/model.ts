/**
 * generators/model.json and the dataset codes, so tests cover new datasets and relations without
 * being edited.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as lib from '../dist/lib/index.js';

export type Relation = { from: string; field: string; to: string; property: string; code_field: string };
export type Reverse = { on: string; property: string; from: string; field: string };
export type Shortcut = { on: string; property: string; via: string[] };
export type Model = { entities: Record<string, string>; relations: Relation[]; reverse: Reverse[]; shortcuts: Shortcut[]; helpers: Record<string, string[]> };

/** What every generated entity class offers, for tests that iterate over all of them. */
export type EntityClass = { from(code: string): { code: string } & Record<string, unknown>; tryFrom(code: string): unknown };

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export const model: Model = JSON.parse(readFileSync(join(root, 'generators', 'model.json'), 'utf8'));

export function entityClass(dataset: string): EntityClass {
    return (lib as unknown as Record<string, EntityClass>)[model.entities[dataset]];
}

/** Every code in the dataset, as data.json has them. */
export function codes(dataset: string): string[] {
    const rows = JSON.parse(readFileSync(join(root, 'datasets', dataset, 'data.json'), 'utf8'));
    delete rows.$schema;
    return Object.keys(rows);
}

export function camel(name: string): string {
    return name.replace(/_(.)/g, (_, c: string) => c.toUpperCase());
}

/** A relation's value as a list of entities: [], [entity] or the list itself. */
export function targets(value: unknown): { code: string }[] {
    return (Array.isArray(value) ? value : value === null ? [] : [value]) as { code: string }[];
}
