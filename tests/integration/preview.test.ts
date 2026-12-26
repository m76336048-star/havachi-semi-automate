import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSession, type State } from '../../src/session/index.ts';
import { createPreviewSource } from '../fixtures/preview.ts';

test('preview searches normalized names and preserves duplicate-name regions', async () => {
  const source = createPreviewSource();
  const [persian, latin, duplicateNames, missing] = await Promise.all([
    source.search('شير'),
    source.search('  SHI '),
    source.search('bahar'),
    source.search('نمونه ناموجود'),
  ]);

  assert.deepEqual(persian, [{ id: 'shiraz', name: 'شیراز', region: 'فارس' }]);
  assert.deepEqual(latin, persian);
  assert.deepEqual(
    duplicateNames.map(({ name, region }) => ({ name, region })),
    [
      { name: 'بهار', region: 'همدان' },
      { name: 'بهار', region: 'فارس' },
    ],
  );
  assert.deepEqual(missing, []);
  const [firstCity, secondCity] = duplicateNames;
  assert.ok(firstCity && secondCity);
  assert.deepEqual(await source.read(firstCity.id), {
    temperature: 17,
    updatedAt: '09:30',
  });
  assert.deepEqual(await source.read(secondCity.id), {
    temperature: 23,
    updatedAt: '09:30',
  });
});

test('offline selection recovers from the first simulated search failure', async () => {
  const states: State[] = [];
  const session = createSession(createPreviewSource(), (state) => states.push(state));
  const latest = () => states.at(-1);

  await session.search('نمونه ناموجود');
  assert.equal(latest()?.phase, 'empty');
  assert.deepEqual(latest()?.cities, []);

  await session.search('خطا');
  assert.equal(latest()?.phase, 'error');
  await session.retry();
  assert.equal(latest()?.phase, 'results');
  assert.deepEqual(latest()?.cities, [{ id: 'tehran', name: 'تهران', region: 'تهران' }]);

  await session.select('tehran');
  assert.equal(latest()?.phase, 'ready');
  assert.deepEqual(latest()?.reading, { temperature: 21, updatedAt: '09:30' });

  session.clear();
  assert.equal(latest()?.phase, 'idle');
  assert.equal(latest()?.reading, undefined);
});
