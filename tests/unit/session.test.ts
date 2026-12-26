import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createSession,
  validateQuery,
  type City,
  type Reading,
  type Source,
  type State,
} from '../../src/session/index.ts';

const firstCity: City = { id: 'first', name: 'بهار', region: 'همدان' };
const secondCity: City = { id: 'second', name: 'بهار', region: 'فارس' };
const sample: Reading = { temperature: 23, updatedAt: '09:30' };

function controlled<T>() {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  return { promise, resolve, reject };
}

function observe(source: Source) {
  const states: State[] = [];
  const session = createSession(source, (state) => states.push(state));
  return { session, latest: () => states.at(-1), states };
}

test('validates trimmed queries by Unicode code points', () => {
  assert.equal(validateQuery('  تهران\n'), 'تهران');
  assert.equal(validateQuery('\t   \n'), null);
  assert.equal(validateQuery('ژ'), 'ژ');
  assert.equal(validateQuery('📍'.repeat(100)), '📍'.repeat(100));
  assert.equal(validateQuery('📍'.repeat(101)), null);
});

test('invalid queries and unknown result IDs never reach the source', async () => {
  const searches: string[] = [];
  const reads: string[] = [];
  const { session, latest } = observe({
    async search(query) {
      searches.push(query);
      return [firstCity];
    },
    async read(id) {
      reads.push(id);
      return sample;
    },
  });

  await session.select(firstCity.id);
  await session.search('  ');
  assert.equal(latest()?.phase, 'invalid');
  await session.search('📍'.repeat(101));
  assert.equal(latest()?.phase, 'invalid');
  await session.search('  بهار ');
  assert.equal(latest()?.phase, 'results');
  await session.select(secondCity.id);
  assert.deepEqual(searches, ['بهار']);
  assert.deepEqual(reads, []);
});

test('selects by ID and only shows a reading after the source completes', async () => {
  const reading = controlled<Reading>();
  const readIds: string[] = [];
  const { session, latest } = observe({
    async search() {
      return [firstCity, secondCity];
    },
    read(id) {
      readIds.push(id);
      return reading.promise;
    },
  });

  const search = session.search('بهار');
  assert.equal(latest()?.phase, 'searching');
  await search;
  assert.deepEqual(latest()?.cities, [firstCity, secondCity]);
  assert.deepEqual(readIds, []);

  const selecting = session.select(secondCity.id);
  assert.equal(latest()?.phase, 'loading');
  assert.equal(latest()?.reading, undefined);
  assert.deepEqual(readIds, [secondCity.id]);
  reading.resolve(sample);
  await selecting;

  assert.equal(latest()?.phase, 'ready');
  assert.deepEqual(latest()?.city, secondCity);
  assert.deepEqual(latest()?.reading, sample);
});

test('a superseded search result cannot replace the latest search', async () => {
  const oldResults = controlled<City[]>();
  const { session, latest } = observe({
    search(query) {
      return query === 'old' ? oldResults.promise : Promise.resolve([secondCity]);
    },
    async read() {
      return sample;
    },
  });

  const oldSearch = session.search('old');
  await session.search('new');
  oldResults.resolve([firstCity]);
  await oldSearch;
  assert.equal(latest()?.phase, 'results');
  assert.deepEqual(latest()?.cities, [secondCity]);
});

test('clearing a loading selection discards the pending reading', async () => {
  const oldReading = controlled<Reading>();
  const { session, latest, states } = observe({
    async search() {
      return [firstCity];
    },
    read() {
      return oldReading.promise;
    },
  });

  await session.search('بهار');
  const pending = session.select(firstCity.id);
  assert.equal(latest()?.phase, 'loading');
  session.clear();
  assert.equal(latest()?.phase, 'idle');
  const statesAfterClear = states.length;
  oldReading.resolve(sample);
  await pending;

  assert.equal(states.length, statesAfterClear);
  assert.deepEqual(latest()?.cities, []);
  assert.equal(latest()?.city, undefined);
  assert.equal(latest()?.reading, undefined);
});

test("new selection stays ready when the previous city's read later fails", async () => {
  const previousReading = controlled<Reading>();
  const { session, latest } = observe({
    async search() {
      return [firstCity, secondCity];
    },
    read(id) {
      return id === firstCity.id ? previousReading.promise : Promise.resolve(sample);
    },
  });

  await session.search('first');
  const oldSelection = session.select(firstCity.id);
  await session.search('second');
  await session.select(secondCity.id);
  previousReading.reject(new Error('Late fixture failure'));
  await oldSelection;

  assert.equal(latest()?.phase, 'ready');
  assert.deepEqual(latest()?.city, secondCity);
  assert.deepEqual(latest()?.reading, sample);
});

test('a read failure is recoverable by retrying only the selected result', async () => {
  const reads: string[] = [];
  const { session, latest } = observe({
    async search() {
      return [firstCity, secondCity];
    },
    async read(id) {
      reads.push(id);
      if (reads.length === 1) throw new Error('Simulated read failure');
      return sample;
    },
  });
  await session.search('بهار');
  await session.select(secondCity.id);
  assert.equal(latest()?.phase, 'error');
  assert.equal(latest()?.reading, undefined);

  await session.retry();
  assert.deepEqual(reads, [secondCity.id, secondCity.id]);
  assert.equal(latest()?.phase, 'ready');
  assert.deepEqual(latest()?.reading, sample);
});
