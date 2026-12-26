export type City = { id: string; name: string; region: string };
export type Reading = { temperature: number; updatedAt: string };
export type Source = {
  search(query: string): Promise<City[]>;
  read(id: string): Promise<Reading>;
};

export type State = {
  phase: 'idle' | 'invalid' | 'searching' | 'empty' | 'results' | 'loading' | 'ready' | 'error';
  cities: City[];
  city?: City;
  reading?: Reading;
};

export function validateQuery(raw: string): string | null {
  const query = raw.trim();
  if (query.length === 0) return null;
  let count = 0;
  for (let offset = 0; offset < query.length; count++) {
    if (count === 100) return null;
    const codePoint = query.codePointAt(offset) ?? 0;
    offset += codePoint > 0xffff ? 2 : 1;
  }
  return query;
}

export function createSession(source: Source, onChange: (state: State) => void) {
  let version = 0;
  let cities: City[] = [];
  let recovery: (() => Promise<void>) | undefined;

  async function search(raw: string): Promise<void> {
    const operation = ++version;
    cities = [];
    recovery = undefined;
    const query = validateQuery(raw);
    if (query === null) {
      onChange({ phase: 'invalid', cities });
      return;
    }

    onChange({ phase: 'searching', cities });
    if (operation !== version) return;

    let results: City[];
    try {
      results = (await source.search(query)).slice(0, 5);
    } catch {
      if (operation !== version) return;
      recovery = () => search(query);
      onChange({ phase: 'error', cities });
      return;
    }
    if (operation !== version) return;
    cities = results;
    onChange({ phase: cities.length ? 'results' : 'empty', cities });
  }

  async function load(city: City): Promise<void> {
    const operation = ++version;
    recovery = undefined;
    onChange({ phase: 'loading', cities, city });
    if (operation !== version) return;

    let reading: Reading;
    try {
      reading = await source.read(city.id);
    } catch {
      if (operation !== version) return;
      recovery = () => load(city);
      onChange({ phase: 'error', cities, city });
      return;
    }
    if (operation !== version) return;
    onChange({ phase: 'ready', cities, city, reading });
  }

  return {
    search,
    async select(id: string): Promise<void> {
      const city = cities.find((result) => result.id === id);
      if (city) await load(city);
    },
    async retry(): Promise<void> {
      await recovery?.();
    },
    clear(): void {
      version++;
      cities = [];
      recovery = undefined;
      onChange({ phase: 'idle', cities });
    },
  };
}
