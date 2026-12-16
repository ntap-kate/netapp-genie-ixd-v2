/**
 * DesignOptions
 * ---------------------------------------------------------------------------
 * A small temporary panel on the AI page so Kate can flip between options and
 * pick favourites (choices are remembered and can be set by URL, e.g.
 * ?ph=roll&bg=aurora). Once the choice is made we delete this panel.
 */
interface Group {
  key: 'nx' | 'hl' | 'glow' | 'mag' | 'lines' | 'drift' | 'live' | 'eb';
  label: string;
  options: { value: string; label: string }[];
  fallback: string;
}

const GROUPS: Group[] = [
  {
    key: 'nx',
    label: 'Form → Next steps',
    fallback: 'soft',
    options: [
      { value: 'soft', label: 'Soft fade' },
      { value: 'wipe', label: 'Hard wipe' },
    ],
  },
  {
    key: 'hl',
    label: 'NEW · Headline reveal',
    fallback: 'off',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'rise', label: 'Word rise' },
      { value: 'mask', label: 'Line mask' },
    ],
  },
  {
    key: 'glow',
    label: 'NEW · Light follows cursor',
    fallback: 'off',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'on', label: 'On' },
    ],
  },
  {
    key: 'mag',
    label: 'NEW · Magnetic buttons',
    fallback: 'off',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'on', label: 'On' },
    ],
  },
  {
    key: 'lines',
    label: 'NEW · Lines draw in',
    fallback: 'off',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'on', label: 'On' },
    ],
  },
  {
    key: 'drift',
    label: 'NEW · Photo drift',
    fallback: 'off',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'on', label: 'On' },
    ],
  },
  {
    key: 'live',
    label: 'NEW · Living texture',
    fallback: 'off',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'on', label: 'On' },
    ],
  },
  {
    key: 'eb',
    label: 'NEW · Eyebrow rule',
    fallback: 'off',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'on', label: 'On' },
    ],
  },
];

export class DesignOptions {
  mount(): void {
    // One-time reset: the experimental motion toggles start OFF for everyone (a toggle left on in the browser can change spacing).
    if (localStorage.getItem('opt-v') !== '3') {
      ['hl', 'glow', 'mag', 'lines', 'drift', 'live', 'eb'].forEach((k) => localStorage.removeItem(`opt-${k}`));
      localStorage.setItem('opt-v', '3');
    }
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
    // Defer so listeners (mounted after this panel) are ready on first run.
    queueMicrotask(() =>
      window.dispatchEvent(new CustomEvent('design-option', { detail: { key: g.key, value } }))
    );
  }
}
