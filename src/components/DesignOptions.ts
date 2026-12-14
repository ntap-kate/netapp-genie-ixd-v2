/**
 * DesignOptions
 * ---------------------------------------------------------------------------
 * A small temporary panel on the AI page so Kate can flip between options and
 * pick favourites (choices are remembered and can be set by URL, e.g.
 * ?ph=roll&bg=aurora). Once the choice is made we delete this panel.
 */
interface Group {
  key: 'ph' | 'bg' | 'acc' | 'circ' | 'card' | 'marrow';
  label: string;
  options: { value: string; label: string }[];
  fallback: string;
}

const GROUPS: Group[] = [
  {
    key: 'ph',
    label: 'Prompt question animation',
    fallback: 'type',
    options: [
      { value: 'type', label: 'Typewriter' },
      { value: 'words', label: 'Word rise' },
    ],
  },
  {
    key: 'bg',
    label: 'Parallax (light sections)',
    fallback: 'drift',
    options: [
      { value: 'drift', label: 'Drift' },
      { value: 'veil', label: 'Veil' },
      { value: 'depth', label: 'Depth' },
      { value: 'breathe', label: 'Breathe' },
      { value: 'ribbons', label: 'Ribbons' },
    ],
  },
  {
    key: 'acc',
    label: 'Accordion hover',
    fallback: 'move',
    options: [
      { value: 'move', label: 'Lines move' },
      { value: 'title', label: 'Title nudge' },
    ],
  },
  {
    key: 'circ',
    label: 'Accordion circle hover',
    fallback: 'tint',
    options: [
      { value: 'tint', label: 'Soft tint' },
      { value: 'purple', label: 'Purple' },
      { value: 'cyan', label: 'Cyan' },
      { value: 'ring', label: 'Ring' },
      { value: 'none', label: 'None' },
    ],
  },
  {
    key: 'card',
    label: 'Card hover',
    fallback: 'zoom',
    options: [
      { value: 'zoom', label: 'Zoom' },
      { value: 'lift', label: 'Lift' },
      { value: 'sheen', label: 'Sheen' },
      { value: 'glow', label: 'Glow' },
    ],
  },
  {
    key: 'marrow',
    label: 'Manage-link arrow hover',
    fallback: 'black',
    options: [
      { value: 'black', label: 'Black' },
      { value: 'purple', label: 'Purple' },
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
    if (g.key === 'acc' || g.key === 'circ' || g.key === 'card' || g.key === 'marrow') document.body.dataset[g.key] = value;
    // Defer so listeners (mounted after this panel) are ready on first run.
    queueMicrotask(() =>
      window.dispatchEvent(new CustomEvent('design-option', { detail: { key: g.key, value } }))
    );
  }
}
