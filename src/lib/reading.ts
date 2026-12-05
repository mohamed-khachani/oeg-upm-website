export function readingProgress(
  scrollY: number,
  articleTop: number,
  articleHeight: number,
  viewportHeight: number,
  headerHeight: number,
) {
  const distance = Math.max(1, articleHeight - viewportHeight + headerHeight);
  return Math.max(
    0,
    Math.min(1, (scrollY + headerHeight - articleTop) / distance),
  );
}

export function setupReadingProgress(signal: AbortSignal) {
  const article = document.querySelector<HTMLElement>('[data-reading-article]');
  if (!article) return;
  const meter = document.querySelector<HTMLElement>('[data-reading-progress]');
  const fill = document.querySelector<HTMLElement>(
    '[data-reading-progress-fill]',
  );
  const counters = Array.from(
    document.querySelectorAll<HTMLElement>('[data-reading-percent]'),
  );
  const headings = Array.from(
    article.querySelectorAll<HTMLElement>('h2[id],h3[id]'),
  );
  const links = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-article-toc] a[href]'),
  );
  let frame = 0;
  function update() {
    frame = 0;
    const headerHeight =
      (document.querySelector('.site-header')?.getBoundingClientRect().height ||
        84) + 24;
    const rect = article!.getBoundingClientRect();
    const progress = readingProgress(
      scrollY,
      scrollY + rect.top,
      rect.height,
      innerHeight,
      headerHeight,
    );
    if (fill) fill.style.transform = `scaleX(${progress})`;
    const value = Math.round(progress * 100);
    meter?.setAttribute('aria-valuenow', String(value));
    counters.forEach((el) => {
      el.textContent = value + '%';
    });
    let active = headings[0];
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= headerHeight + 35)
        active = heading;
      else break;
    }
    links.forEach((a) => {
      const current = decodeURIComponent(a.hash.slice(1)) === active?.id;
      if (current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { passive: true, signal });
  links.forEach((a) =>
    a.addEventListener(
      'click',
      (event) => {
        const target = document.getElementById(
          decodeURIComponent(a.hash.slice(1)),
        );
        if (!target) return;
        event.preventDefault();
        document
          .querySelectorAll<HTMLDetailsElement>(
            '.article-contents-mobile[open]',
          )
          .forEach((d) => (d.open = false));
        const offset =
          (document.querySelector('.site-header')?.getBoundingClientRect()
            .height || 84) + 24;
        window.scrollTo({
          top: target.getBoundingClientRect().top + scrollY - offset,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth',
        });
        history.replaceState(
          history.state,
          '',
          location.pathname + location.search + a.hash,
        );
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      },
      { signal },
    ),
  );
  const observer = new ResizeObserver(schedule);
  observer.observe(article);
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
    { once: true },
  );
  update();
}
