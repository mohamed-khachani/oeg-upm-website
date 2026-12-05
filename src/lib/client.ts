import { ui } from './i18n';
import { setupFilters } from './filters';
import { rank, type SearchRecord } from './search-client';

let pageController: AbortController | undefined;
function initPage() {
  pageController?.abort();
  pageController = new AbortController();
  const { signal } = pageController;
  const onDocument = (
    type: 'keydown',
    handler: (event: KeyboardEvent) => void,
  ) => document.addEventListener(type, handler, { signal });
  const es = document.body.dataset.lang === 'es',
    lang = es ? 'es' : 'en';
  const $ = <T extends Element = HTMLElement>(s: string) =>
    document.querySelector<T>(s);
  const $$ = <T extends Element = HTMLElement>(s: string) =>
    Array.from(document.querySelectorAll<T>(s));
  function save(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {}
  }
  function notify(message: string) {
    const el = $('[data-toast]');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    setTimeout(() => {
      el.hidden = true;
    }, 2500);
  }
  $$<HTMLAnchorElement>('[data-language]').forEach((a) =>
    a.addEventListener('click', () => {
      save('oeg-language', a.dataset.language!);
      a.href += location.search + location.hash;
    }),
  );
  const menu = $('[data-menu]');
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    $('#primary-nav')?.classList.toggle('is-open', open);
  });
  const media = matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener(
    'change',
    () => {
      try {
        if (!localStorage.getItem('oeg-theme'))
          document.documentElement.dataset.theme = media.matches
            ? 'dark'
            : 'light';
      } catch {}
    },
    { signal },
  );
  function theme(next: string, button: HTMLElement, system = false) {
    const apply = () => {
      document.documentElement.dataset.theme = next;
      save('oeg-theme', system ? null : next);
    };
    if (
      !document.startViewTransition ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      apply();
      return;
    }
    const { left, top, width, height } = button.getBoundingClientRect();
    const x = left + width / 2,
      y = top + height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    const transition = document.startViewTransition(apply);
    void transition.ready.then(() =>
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 550,
          easing: 'cubic-bezier(.22,.61,.36,1)',
          pseudoElement: '::view-transition-new(root)',
        },
      ),
    );
  }
  $('[data-theme-toggle]')?.addEventListener('click', (e) =>
    theme(
      document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark',
      e.currentTarget as HTMLElement,
    ),
  );
  $('[data-theme-system]')?.addEventListener('click', (e) => {
    theme(
      media.matches ? 'dark' : 'light',
      e.currentTarget as HTMLElement,
      true,
    );
    notify(ui(lang, 'system-theme-restored'));
  });
  $$('[data-pause]').forEach((button) =>
    button.addEventListener('click', () => {
      const graph = button.closest('[data-graph]')!;
      const paused = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(paused));
      button.setAttribute(
        'aria-label',
        paused ? ui(lang, 'resume-animation') : ui(lang, 'pause-animation'),
      );
      graph.classList.toggle('is-paused', paused);
      const svg = graph.querySelector('svg') as SVGSVGElement;
      paused ? svg.pauseAnimations() : svg.unpauseAnimations();
      const label = button.querySelector('[data-pause-text]');
      if (label)
        label.textContent = paused ? ui(lang, 'resume') : ui(lang, 'pause');
    }),
  );
  if (matchMedia('(prefers-reduced-motion: reduce)').matches)
    $$<SVGSVGElement>('[data-graph]>svg').forEach((svg) =>
      svg.pauseAnimations(),
    );
  $$('[data-research-explorer]').forEach((explorer) => {
    const tabs = Array.from(
      explorer.querySelectorAll<HTMLButtonElement>('[data-research-tab]'),
    );
    function activate(tab: HTMLButtonElement) {
      tabs.forEach((t) => {
        t.setAttribute('aria-selected', String(t === tab));
        t.tabIndex = t === tab ? 0 : -1;
      });
      explorer
        .querySelectorAll<HTMLElement>('[data-research-panel]')
        .forEach((p) => {
          p.hidden = p.dataset.researchPanel !== tab.dataset.researchTab;
          if (
            !p.hidden &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches
          )
            p.animate(
              [
                { opacity: 0, transform: 'translateY(8px)' },
                { opacity: 1, transform: 'translateY(0)' },
              ],
              { duration: 280, easing: 'ease-out' },
            );
        });
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        const key = e.key;
        const target =
          key === 'ArrowRight' || key === 'ArrowDown'
            ? (i + 1) % tabs.length
            : key === 'ArrowLeft' || key === 'ArrowUp'
              ? (i + tabs.length - 1) % tabs.length
              : key === 'Home'
                ? 0
                : key === 'End'
                  ? tabs.length - 1
                  : -1;
        if (target >= 0) {
          e.preventDefault();
          activate(tabs[target]!);
          tabs[target]!.focus();
        }
      });
    });
  });
  setupFilters(lang);
  $$<HTMLButtonElement>('[data-copy]').forEach((b) =>
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy!);
        notify(b.dataset.done || 'Copied');
      } catch {
        notify(
          ui(lang, 'clipboard-access-failed-select-the-reference-to-copy-it'),
        );
      }
    }),
  );
  let index: SearchRecord[] | null = null;
  async function searchIndex() {
    if (!index) {
      const response = await fetch(`/${lang}/search-index.json`);
      if (!response.ok) throw Error('Search index unavailable');
      index = (await response.json()) as SearchRecord[];
    }
    return index;
  }
  function renderResults(
    container: HTMLElement,
    results: SearchRecord[],
    query: string,
  ) {
    container.replaceChildren();
    if (!query.trim()) {
      const p = document.createElement('p');
      p.textContent = ui(lang, 'type-to-search-oeg');
      container.append(p);
      return;
    }
    if (!results.length) {
      const p = document.createElement('p');
      p.textContent = ui(lang, 'no-results-found-try-a-different-term');
      container.append(p);
      return;
    }
    results.forEach((r) => {
      const a = document.createElement('a');
      a.className = 'search-result';
      a.href = r.url;
      const label = document.createElement('span');
      label.textContent = r.label;
      const heading = document.createElement('h3');
      const words = query.trim().split(/\s+/);
      const text = r.title;
      let cursor = 0;
      const re = new RegExp(
        words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
        'gi',
      );
      for (const m of text.matchAll(re)) {
        const i = m.index!;
        heading.append(document.createTextNode(text.slice(cursor, i)));
        const mark = document.createElement('mark');
        mark.textContent = m[0];
        heading.append(mark);
        cursor = i + m[0].length;
      }
      heading.append(document.createTextNode(text.slice(cursor)));
      const p = document.createElement('p');
      p.textContent = r.description;
      a.append(label, heading, p);
      container.append(a);
    });
  }
  const dialog = $<HTMLDialogElement>('[data-search-dialog]');
  const searchInput = $<HTMLInputElement>('[data-global-search]')!;
  const results = $('[data-search-results]')!;
  function openSearch() {
    if (!dialog?.open) {
      dialog?.showModal();
      searchInput.focus();
      void searchIndex().catch(() => {
        results.textContent = ui(lang, 'search-could-not-be-loaded');
      });
    }
  }
  $$('[data-open-search]').forEach((b) =>
    b.addEventListener('click', openSearch),
  );
  $('[data-close-search]')?.addEventListener('click', () => dialog?.close());
  onDocument('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      dialog?.open ? dialog.close() : openSearch();
    }
  });
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        dialog.close();
    }
  });
  let searchSeq = 0;
  async function runSearch(
    input: HTMLInputElement,
    container: HTMLElement,
    full = false,
  ) {
    const seq = ++searchSeq;
    const query = input.value;
    try {
      const records = await searchIndex();
      if (seq !== searchSeq) return;
      const type = full
        ? $<HTMLSelectElement>('[data-search-type]')?.value || ''
        : '';
      renderResults(
        container,
        rank(records, query, type).slice(0, full ? 100 : 7),
        query,
      );
    } catch {
      container.textContent = ui(
        lang,
        'search-could-not-be-loaded-please-try-again',
      );
    }
  }
  searchInput?.addEventListener('input', () => {
    void runSearch(searchInput, results);
  });
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      results.querySelector<HTMLAnchorElement>('a')?.focus();
    }
  });
  results?.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const links = Array.from(results.querySelectorAll<HTMLAnchorElement>('a'));
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowUp' && i === 0) searchInput.focus();
    else
      links[
        Math.max(
          0,
          Math.min(links.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)),
        )
      ]?.focus();
  });
  const fullInput = $<HTMLInputElement>('[data-full-search]'),
    fullResults = $('[data-full-results]');
  if (fullInput && fullResults) {
    fullInput.value = new URLSearchParams(location.search).get('q') || '';
    const change = () => {
      const type = $<HTMLSelectElement>('[data-search-type]')?.value || '';
      history.replaceState(
        history.state,
        '',
        location.pathname +
          '?' +
          new URLSearchParams({
            q: fullInput.value,
            ...(type ? { type } : {}),
          }),
      );
      void runSearch(fullInput, fullResults, true);
    };
    const select = $<HTMLSelectElement>('[data-search-type]');
    if (select)
      select.value = new URLSearchParams(location.search).get('type') || '';
    fullInput.addEventListener('input', change);
    select?.addEventListener('change', change);
    void runSearch(fullInput, fullResults, true);
  }
  const form = $<HTMLFormElement>('[data-contact-form]');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = $('[data-contact-status]')!;
    if (!form.reportValidity() || !form.dataset.endpoint) return;
    const payload = Object.fromEntries(new FormData(form));
    if (payload.website) return;
    const button = form.querySelector<HTMLButtonElement>(
      'button[type=submit]',
    )!;
    button.disabled = true;
    status.textContent = ui(lang, 'sending');
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      Number(form.dataset.timeout || 10000),
    );
    try {
      const response = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!response.ok) throw Error('Submission failed');
      status.textContent = ui(
        lang,
        'message-sent-thank-you-for-getting-in-touch',
      );
      form.reset();
    } catch {
      status.textContent = ui(
        lang,
        'message-could-not-be-sent-please-try-again',
      );
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
    }
  });
}
document.addEventListener('astro:page-load', initPage);
