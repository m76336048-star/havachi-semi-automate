import type { City, Reading, Source } from '../../src/session/index.ts';

const fixtures = [
  { id: 'tehran', name: 'تهران', region: 'تهران', alias: 'tehran', temperature: 21 },
  { id: 'shiraz', name: 'شیراز', region: 'فارس', alias: 'shiraz', temperature: 24 },
  {
    id: 'tabriz',
    name: 'تبریز',
    region: 'آذربایجان شرقی',
    alias: 'tabriz',
    temperature: 12,
  },
  { id: 'bahar-hamedan', name: 'بهار', region: 'همدان', alias: 'bahar', temperature: 17 },
  { id: 'bahar-fars', name: 'بهار', region: 'فارس', alias: 'bahar', temperature: 23 },
] as const;

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 350));

function normalize(input: string): string {
  return input.trim().toLowerCase().replaceAll('ي', 'ی').replaceAll('ك', 'ک');
}

export function createPreviewSource(): Source {
  let firstFailurePending = true;

  return {
    async search(query): Promise<City[]> {
      const normalized = normalize(query);
      // Enter خطا to try the retry flow. The first request fails once per tab.
      const simulateFailure = normalized === 'خطا' && firstFailurePending;
      if (simulateFailure) firstFailurePending = false;
      await pause();
      if (simulateFailure) throw new Error('Simulated fixture search failure');
      if (!normalized) return [];

      const searchTerm = normalized === 'خطا' ? 'tehran' : normalized;
      return fixtures
        .filter(({ name, alias }) => name.includes(searchTerm) || alias.includes(searchTerm))
        .slice(0, 5)
        .map(({ id, name, region }) => ({ id, name, region }));
    },

    async read(id): Promise<Reading> {
      await pause();
      const fixture = fixtures.find((city) => city.id === id);
      if (!fixture) throw new Error('Unknown fixture city');
      return { temperature: fixture.temperature, updatedAt: '09:30' };
    },
  };
}
