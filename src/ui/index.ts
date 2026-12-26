import { createSession, type Source, type State } from '../session/index.ts';

export function mountPreview(source: Source): void {
  const form = document.querySelector<HTMLFormElement>('#city-search')!;
  const input = document.querySelector<HTMLInputElement>('#city-query')!;
  const submit = document.querySelector<HTMLButtonElement>('.search-submit')!;
  const status = document.querySelector<HTMLParagraphElement>('#search-status')!;
  const results = document.querySelector<HTMLDivElement>('#search-results')!;
  const suggestions = document.querySelector<HTMLDivElement>('#suggestions')!;
  const current = document.querySelector<HTMLElement>('#current')!;
  const cityName = document.querySelector<HTMLHeadingElement>('#city-name')!;
  const reading = document.querySelector<HTMLDivElement>('#current-reading')!;
  const clear = document.querySelector<HTMLButtonElement>('#clear-city')!;
  const session = createSession(source, render);

  function render(state: State): void {
    status.textContent = message(state);
    if (state.phase === 'invalid') {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', status.id);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }

    suggestions.hidden = state.phase !== 'idle';
    results.replaceChildren();
    reading.replaceChildren();
    current.hidden = !state.city;
    cityName.replaceChildren();
    if (state.city) {
      cityName.append(isolate(state.city.name), '، ', isolate(state.city.region));
    }

    if (state.phase === 'results') {
      const list = document.createElement('ul');
      list.className = 'city-results';
      for (const city of state.cities) {
        const item = document.createElement('li');
        const choose = document.createElement('button');
        const region = isolate(city.region);
        region.className = 'city-region';
        choose.type = 'button';
        choose.append(isolate(city.name), ' ', region);
        choose.addEventListener('click', () => {
          void session.select(city.id);
          cityName.focus();
        });
        item.append(choose);
        list.append(item);
      }
      results.append(list);
    }

    if (state.phase === 'ready' && state.reading) {
      const announcement = document.createElement('span');
      announcement.className = 'sr-only';
      announcement.append(
        ' دما ',
        isolate(`${state.reading.temperature} °C`, 'ltr'),
        '، آخرین به‌روزرسانی ',
        isolate(state.reading.updatedAt, 'ltr'),
      );
      status.append(announcement);

      const temperature = document.createElement('p');
      temperature.className = 'temperature';
      temperature.append(isolate(`${state.reading.temperature} °C`, 'ltr'));
      const updated = document.createElement('p');
      updated.className = 'update-time';
      updated.append('آخرین به‌روزرسانی ', isolate(state.reading.updatedAt, 'ltr'));
      reading.append(temperature, updated);
    }

    if (state.phase === 'error') {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'secondary-button';
      retry.textContent = 'تلاش دوباره';
      retry.addEventListener('click', () => {
        if (state.city) cityName.focus();
        else input.focus();
        void session.retry();
      });
      (state.city ? reading : results).append(retry);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void session.search(input.value);
  });
  input.addEventListener('input', () => session.clear());

  for (const suggestion of suggestions.querySelectorAll<HTMLButtonElement>('button')) {
    suggestion.addEventListener('click', () => {
      input.value = suggestion.dataset.query ?? '';
      input.focus();
      void session.search(input.value);
    });
    suggestion.disabled = false;
  }

  function clearSelection(): void {
    input.value = '';
    session.clear();
  }

  clear.addEventListener('click', () => {
    clearSelection();
    input.focus();
  });
  window.addEventListener('pagehide', clearSelection);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) clearSelection();
  });

  input.disabled = false;
  submit.disabled = false;
}

function isolate(text: string, direction = 'auto'): HTMLElement {
  const node = document.createElement('bdi');
  node.dir = direction;
  node.textContent = text;
  return node;
}

function message(state: State): string {
  switch (state.phase) {
    case 'idle':
      return '';
    case 'invalid':
      return 'نام شهر باید بین ۱ تا ۱۰۰ نویسه باشد.';
    case 'empty':
      return 'شهری پیدا نشد. نام دیگری را امتحان کنید.';
    case 'searching':
      return 'در حال جستجو…';
    case 'results':
      return 'یک شهر را از فهرست انتخاب کنید.';
    case 'loading':
      return 'در حال بارگذاری دما…';
    case 'ready':
      return 'دما به‌روز شد.';
    case 'error':
      return state.city ? 'دریافت دما انجام نشد.' : 'جستجو انجام نشد.';
  }
}
