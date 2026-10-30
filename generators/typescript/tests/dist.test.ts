/**
 * dist/ must be exactly what the generator produces from the current datasets: catches hand edits
 * and a forgotten regenerate.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const generator = join(dirname(fileURLToPath(import.meta.url)), '..');

/** path relative to root => content hash, for everything the generator writes */
function files(root: string): Map<string, string> {
    const result = new Map<string, string>();
    for (const entry of ['package.json', 'tsconfig.json', 'LICENSE', 'NOTICE', 'src', 'lib', 'data']) {
        const paths = !['src', 'lib', 'data'].includes(entry) ? [entry] : readdirSync(join(root, entry), { recursive: true, withFileTypes: true })
            .filter((e) => e.isFile())
            .map((e) => relative(root, join(e.parentPath, e.name)));
        for (const path of paths) {
            result.set(path, createHash('sha256').update(readFileSync(join(root, path))).digest('hex'));
        }
    }
    return new Map([...result].sort());
}

test('dist matches a fresh generation', (t) => {
    // inside the generator folder, so tsc finds node_modules/@types/node
    const output = join(generator, `.tmp-dist-${randomBytes(4).toString('hex')}`);
    t.after(() => rmSync(output, { recursive: true, force: true }));

    const run = spawnSync(process.execPath, [join(generator, 'generate.ts'), output], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stdout + run.stderr);

    const fresh = files(output);
    const committed = files(join(generator, 'dist'));
    assert.deepEqual([...committed.keys()], [...fresh.keys()], 'dist/ has missing or extra files; run generate.ts');
    for (const [path, hash] of fresh) {
        assert.equal(committed.get(path), hash, `dist/${path} is out of date; run generate.ts`);
    }
});
