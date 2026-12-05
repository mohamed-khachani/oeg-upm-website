let changing = false;

export function revealGeometry(
  rect: { left: number; top: number; width: number; height: number },
  width: number,
  height: number,
) {
  const x = Math.max(0, Math.min(width, rect.left + rect.width / 2));
  const y = Math.max(0, Math.min(height, rect.top + rect.height / 2));
  return {
    x,
    y,
    radius: Math.ceil(
      Math.hypot(Math.max(x, width - x), Math.max(y, height - y)),
    ),
  };
}

export function setupThemeSwitcher(signal: AbortSignal) {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector<HTMLButtonElement>(
    '[data-theme-toggle]',
  );
  const reset = document.querySelector<HTMLButtonElement>(
    '[data-theme-system]',
  );
  const store = (value: string | null) => {
    try {
      if (value) localStorage.setItem('oeg-theme', value);
      else localStorage.removeItem('oeg-theme');
    } catch {
      /* Preferences still work when storage is unavailable. */
    }
  };

  system.addEventListener(
    'change',
    () => {
      try {
        if (!localStorage.getItem('oeg-theme'))
          root.dataset.theme = system.matches ? 'dark' : 'light';
      } catch {
        root.dataset.theme = system.matches ? 'dark' : 'light';
      }
    },
    { signal },
  );

  async function change(next: string, button: HTMLElement, useSystem = false) {
    if (changing) return;
    store(useSystem ? null : next);
    if (root.dataset.theme === next) return;
    const apply = () => {
      root.dataset.theme = next;
    };
    if (!document.startViewTransition || reduced.matches) {
      apply();
      return;
    }

    changing = true;
    toggle?.setAttribute('aria-busy', 'true');
    const { x, y, radius } = revealGeometry(
      button.getBoundingClientRect(),
      innerWidth,
      innerHeight,
    );
    // During a theme change the entire page is one snapshot. Named Astro image
    // and layout layers would otherwise escape the circular reveal.
    root.dataset.themeTransition = 'true';
    let transition: ViewTransition | undefined;
    try {
      transition = document.startViewTransition(apply);
      await transition.ready;
      const animation = root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 520,
          easing: 'cubic-bezier(.16,1,.3,1)',
          fill: 'both',
          pseudoElement: '::view-transition-new(root)',
        },
      );
      await animation.finished;
      await transition.finished;
    } catch {
      // A route change or backgrounded tab may skip a native transition.
      transition?.skipTransition();
      apply();
    } finally {
      delete root.dataset.themeTransition;
      toggle?.removeAttribute('aria-busy');
      changing = false;
    }
  }
  toggle?.addEventListener(
    'click',
    () => {
      void change(root.dataset.theme === 'dark' ? 'light' : 'dark', toggle);
    },
    { signal },
  );
  reset?.addEventListener(
    'click',
    () => {
      void change(system.matches ? 'dark' : 'light', reset, true);
    },
    { signal },
  );
}
