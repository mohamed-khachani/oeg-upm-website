import { ui } from './i18n';
export function setupFilters(lang: 'en' | 'es') {
  const bar = document.querySelector<HTMLElement>('[data-filters]'),
    list = document.querySelector<HTMLElement>('[data-list]');
  if (!bar || !list) return;
  const entries = Array.from(
    list.querySelectorAll<HTMLElement>('[data-entry]'),
  );
  const input = bar.querySelector<HTMLInputElement>('[data-filter-text]')!;
  const fields = [
    'area',
    'role',
    'year',
    'kind',
    'author',
    'project',
    'access',
    'license',
    'membership',
  ] as const;
  const sort = bar.querySelector<HTMLSelectElement>('[data-sort]')!;
  const grouped = list.dataset.grouped === 'true';
  const parents = new Map(entries.map((e) => [e, e.parentElement!]));
  const params = new URLSearchParams(location.search);
  input.value = params.get('q') || '';
  fields.forEach((k) => {
    const select = bar.querySelector<HTMLSelectElement>(`[data-filter-${k}]`);
    if (select) select.value = params.get(k) || '';
  });
  if (params.has('sort')) sort.value = params.get('sort')!;
  const searchPanel = bar.querySelector<HTMLElement>('[data-search-panel]');
  const searchToggle = bar.querySelector<HTMLButtonElement>(
    '[data-toggle-search]',
  );
  function showSearch(open: boolean, focus = false) {
    if (!searchPanel || !searchToggle) return;
    searchPanel.hidden = !open;
    searchToggle.setAttribute('aria-expanded', String(open));
    if (open && focus) input.focus({ preventScroll: true });
  }
  if (searchToggle) {
    showSearch(!!input.value || fields.some((k) => params.has(k)));
    searchToggle.addEventListener('click', () =>
      showSearch(!!searchPanel?.hidden, true),
    );
    bar
      .querySelector('[data-close-filter-search]')
      ?.addEventListener('click', () => {
        showSearch(false);
        searchToggle.focus({ preventScroll: true });
      });
  }
  let page = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = 10;
  const pagination = document.createElement('nav');
  pagination.className = 'pagination';
  pagination.setAttribute('aria-label', ui(lang, 'pagination'));
  list.after(pagination);
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const advanced = bar.querySelector<HTMLElement>('[data-advanced-filters]');
  const toggle = bar.querySelector<HTMLButtonElement>('[data-toggle-filters]');
  toggle?.addEventListener('click', () => {
    if (!advanced) return;
    const open = advanced.hidden;
    advanced.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });
  if (
    fields.some(
      (k) => ['author', 'project', 'access'].includes(k) && params.has(k),
    ) &&
    advanced
  ) {
    advanced.hidden = false;
    toggle?.setAttribute('aria-expanded', 'true');
  }
  function apply(animate = false) {
    const query = norm(input.value),
      terms = query.trim().split(/\s+/).filter(Boolean);
    const sorted = entries
      .slice()
      .sort((a, b) =>
        sort.value === 'az'
          ? (a.dataset.title || '').localeCompare(b.dataset.title || '', lang)
          : sort.value === 'za'
            ? (b.dataset.title || '').localeCompare(a.dataset.title || '', lang)
            : sort.value === 'year'
              ? Number(b.dataset.year || 0) - Number(a.dataset.year || 0)
              : entries.indexOf(a) - entries.indexOf(b),
      );
    const matches: HTMLElement[] = [];
    sorted.forEach((e) => {
      let show = terms.every((q) => norm(e.dataset.filter || '').includes(q));
      fields.forEach((k) => {
        const value = bar!.querySelector<HTMLSelectElement>(
          `[data-filter-${k}]`,
        )?.value;
        if (value)
          show =
            show &&
            (k === 'area'
              ? (e.dataset.areas || '').split(',').includes(value)
              : k === 'role'
                ? (e.dataset.role || '').split(',').includes(value)
                : k === 'author'
                  ? (e.dataset.authors || '').split('|').includes(value)
                  : k === 'project'
                    ? (e.dataset.projects || '').split(',').includes(value)
                    : k === 'kind' && value === 'tools'
                      ? (e.dataset.categories || '')
                          .split(',')
                          .includes('tools')
                      : e.dataset[k] === value);
      });
      if (show) matches.push(e);
      e.hidden = true;
      (grouped ? parents.get(e)! : list!).append(e);
    });
    const count = matches.length,
      pages = grouped ? 1 : Math.max(1, Math.ceil(count / pageSize));
    page = Math.min(page, pages);
    const visible = grouped
      ? matches
      : matches.slice((page - 1) * pageSize, page * pageSize);
    visible.forEach((e) => (e.hidden = false));
    list!
      .querySelectorAll<HTMLElement>('[data-directory-section]')
      .forEach((section) => {
        section.hidden = !Array.from(
          section.querySelectorAll<HTMLElement>('[data-entry]'),
        ).some((e) => !e.hidden);
        const anchor = document.querySelector<HTMLElement>(
          `.directory-index a[href="#${section.id}"]`,
        );
        if (anchor) anchor.hidden = section.hidden;
      });
    bar!.querySelector('[data-count]')!.textContent =
      count + (count === 1 ? ui(lang, 'result') : ui(lang, 'results'));
    document.querySelector<HTMLElement>('[data-no-results]')!.hidden =
      count > 0;
    pagination.replaceChildren();
    if (pages > 1) {
      const pageNumbers =
        pages <= 7
          ? Array.from({ length: pages }, (_, index) => index + 1)
          : [
              ...new Set(
                [1, page - 1, page, page + 1, pages].filter(
                  (number) => number >= 1 && number <= pages,
                ),
              ),
            ].sort((a, b) => a - b);
      let previous = 0;
      for (const i of pageNumbers) {
        if (previous && i - previous > 1) {
          const gap = document.createElement('span');
          gap.textContent = '…';
          gap.setAttribute('aria-hidden', 'true');
          pagination.append(gap);
        }
        previous = i;
        const b = document.createElement('button');
        b.textContent = String(i);
        b.setAttribute('aria-label', ui(lang, 'page') + i);
        if (i === page) b.setAttribute('aria-current', 'page');
        b.addEventListener('click', () => {
          page = i;
          apply(true);
          bar!.scrollIntoView({
            block: 'start',
            behavior: 'auto',
          });
        });
        pagination.append(b);
      }
    }
    const chips = bar!.querySelector<HTMLElement>('[data-active-filters]');
    chips?.replaceChildren();
    fields.forEach((k) => {
      const select = bar!.querySelector<HTMLSelectElement>(
        `[data-filter-${k}]`,
      );
      if (select?.value && chips) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'filter-chip';
        b.textContent = select.selectedOptions[0]!.textContent + ' ×';
        b.setAttribute(
          'aria-label',
          ui(lang, 'remove-filter') + select.selectedOptions[0]!.textContent,
        );
        b.addEventListener('click', () => {
          select.value = '';
          page = 1;
          apply(true);
        });
        chips.append(b);
      }
    });
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      visible.forEach((e, i) =>
        e.animate(
          [
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 280,
            delay: Math.min(i * 30, 150),
            easing: 'cubic-bezier(.2,.7,.2,1)',
          },
        ),
      );
    const next = new URLSearchParams();
    if (input.value) next.set('q', input.value);
    fields.forEach((k) => {
      const value = bar!.querySelector<HTMLSelectElement>(
        `[data-filter-${k}]`,
      )?.value;
      if (value) next.set(k, value);
    });
    if (sort.value !== 'default') next.set('sort', sort.value);
    if (page > 1) next.set('page', String(page));
    history.replaceState(
      history.state,
      '',
      location.pathname +
        (next.size ? '?' + next.toString() : '') +
        location.hash,
    );
  }
  let timer: ReturnType<typeof setTimeout>;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      page = 1;
      apply(true);
    }, 100);
  });
  bar.querySelectorAll('select').forEach((s) =>
    s.addEventListener('change', () => {
      page = 1;
      apply(true);
    }),
  );
  bar.querySelector('[data-filter-reset]')?.addEventListener('click', () => {
    input.value = '';
    bar.querySelectorAll('select').forEach((s) => (s.selectedIndex = 0));
    page = 1;
    apply(true);
  });
  apply();
}
