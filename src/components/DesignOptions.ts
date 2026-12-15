/**
 * DesignOptions
 * ---------------------------------------------------------------------------
 * A small temporary panel on the AI page so Kate can flip between options and
 * pick favourites (choices are remembered and can be set by URL, e.g.
 * ?ph=roll&bg=aurora). Once the choice is made we delete this panel.
 */
interface Group {
  key: 'motion' | 'dir' | 'tx' | 'txo' | 'sdir' | 'orb';
  label: string;
  options: { value: string; label: string }[];
  fallback: string;
}

const GROUPS: Group[] = [
  {
    key: 'sdir',
    label: 'Stats direction',
    fallback: 'down',
    options: [
      { value: 'down', label: 'Down (like the top)' },
      { value: 'side', label: 'Sideways →' },
    ],
  },
  {
    key: 'orb',
    label: 'Limitless AI orb on scroll',
    fallback: 'still',
    options: [
      { value: 'still', label: 'Still' },
      { value: 'rise', label: 'Rise' },
      { value: 'orbit', label: 'Orbit' },
      { value: 'zoom', label: 'Zoom' },
      { value: 'pointer', label: 'Rise + cursor' },
    ],
  },
  {
    key: 'motion',
    label: 'Page motion theme (reloads)',
    fallback: 'calm',
    options: [
      { value: 'calm', label: 'Calm' },
      { value: 'float', label: 'Float' },
      { value: 'crisp', label: 'Crisp' },
      { value: 'cascade', label: 'Cascade' },
    ],
  },
  {
    key: 'dir',
    label: 'Intro scroll direction',
    fallback: 'down',
    options: [
      { value: 'down', label: 'Down (current)' },
      { value: 'side', label: 'Sideways →' },
    ],
  },
  {
    key: 'tx',
    label: 'Dark → light (Welcome slide)',
    fallback: 'soft',
    options: [
      { value: 'soft', label: 'Soft fade' },
      { value: 'wipe', label: 'Hard wipe' },
      { value: 'cut', label: 'Cut' },
    ],
  },
  {
    key: 'txo',
    label: 'Manage → stats → Limitless AI',
    fallback: 'soft',
    options: [
      { value: 'soft', label: 'Soft fade' },
      { value: 'wipe', label: 'Hard wipe' },
      { value: 'cut', label: 'Cut' },
      { value: 'pan', label: 'Slide right →' },
    ],
  },
];

export class DesignOptions {
  mount(): void {
    const params = new URLSearchParams(window.location.search);
    const panel = document.createElement('div');
    panel.className = 'design-options';
    panel.innerHTML = `<p class="design-options__title"><span>Design options</span><button type="button" aria-label="Collapse">–</button></p>`;

    GROUPS.forEach((g) => {
      const saved = params.get(g.key) ?? localStorage.getItem(`opt-${g.key}`) ?? g.fallback;
      const value = g.options.some((o) => o.value === saved) ? saved : g.fallback;
      const wrap = document.createElement('div');
      wrap.className = 'design-options__group';
      wrap.innerHTML = `<span class="design-options__label">${g.label}</span><div class="design-options__chips"></div>`;
      const chips = wrap.querySelector('.design-options__chips')!;
      g.options.forEach((o) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'design-options__chip';
        b.textContent = o.label;
        b.dataset.value = o.value;
        b.addEventListener('click', () => this.set(g, o.value, chips));
        chips.appendChild(b);
      });
      panel.appendChild(wrap);
      this.set(g, value, chips, false);
    });

    panel.querySelector('button[aria-label="Collapse"]')?.addEventListener('click', () => {
      panel.classList.toggle('is-min');
    });
    document.body.appendChild(panel);
  }

  private set(g: Group, value: string, chips: Element, persist = true): void {
    chips.querySelectorAll<HTMLElement>('.design-options__chip').forEach((c) => {
      c.classList.toggle('is-on', c.dataset.value === value);
    });
    if (persist) localStorage.setItem(`opt-${g.key}`, value);
    // Motion themes are read once as the page builds, so changing one re-loads it (the choice is remembered).
    if (persist && g.key === 'motion') {
      const url = new URL(window.location.href);
      url.searchParams.delete('motion');
      window.location.replace(url.toString());
      return;
    }
    // Defer so listeners (mounted after this panel) are ready on first run.
    queueMicrotask(() =>
      window.dispatchEvent(new CustomEvent('design-option', { detail: { key: g.key, value } }))
    );
  }
}
