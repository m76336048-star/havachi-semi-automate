import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';

const projectRoot = resolve(import.meta.dirname, '../..');
const buildScript = join(projectRoot, 'scripts', 'build.mjs');
const cache = join(projectRoot, '.cache');

function assertFixtureRejected(sandbox: string) {
  const build = spawnSync(process.execPath, [buildScript], {
    cwd: sandbox,
    encoding: 'utf8',
    timeout: 15_000,
  });

  assert.ifError(build.error);
  assert.ok(build.status !== null && build.status !== 0, build.stderr);
  assert.match(build.stderr, /Unexpected production input: tests[\\/]fixture\.ts/);
}

test('production build rejects a fixture import before creating or replacing its bundle', () => {
  mkdirSync(cache, { recursive: true });
  const cacheRoot = realpathSync(cache);
  assert.equal(cacheRoot, join(realpathSync(projectRoot), '.cache'));

  const sandbox = mkdtempSync(join(cacheRoot, 'production-guard-'));
  const previousCwd = process.cwd();

  try {
    // Keep the fixture paths relative to the disposable build directory.
    process.chdir(sandbox);
    assert.equal(realpathSync('.'), sandbox);
    mkdirSync('src/ui', { recursive: true });
    mkdirSync('tests');
    writeFileSync('tests/fixture.ts', 'export const fixtureReading = 42;\n');
    writeFileSync(
      'src/ui/index.ts',
      "import { fixtureReading } from '../../tests/fixture.ts';\nexport const reading = fixtureReading;\n",
    );

    assertFixtureRejected(sandbox);
    assert.equal(existsSync('dist'), false);

    const previousBundle = Buffer.from('export const reading = 17;\n');
    mkdirSync('dist');
    writeFileSync('dist/ui.js', previousBundle);

    assertFixtureRejected(sandbox);
    assert.deepEqual(readFileSync('dist/ui.js'), previousBundle);
  } finally {
    process.chdir(previousCwd);
    assert.equal(realpathSync(cache), cacheRoot);
    assert.equal(dirname(resolve(sandbox)), cacheRoot);
    rmSync(sandbox, { recursive: true });
  }
});
