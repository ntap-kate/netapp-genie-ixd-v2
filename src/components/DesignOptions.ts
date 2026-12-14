/**
 * DesignOptions
 * ---------------------------------------------------------------------------
 * A small temporary panel on the AI page so Kate can flip between options and
 * pick favourites (choices are remembered and can be set by URL, e.g.
 * ?ph=roll&bg=aurora). Once the choice is made we delete this panel.
 */
import { iconUrl } from '../utils/assets';

interface Group {
  key: 'ph' | 'bg' | 'btn';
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
    label: 'Light-section background',
    fallback: 'swoosh',
    options: [
      { value: 'swoosh', label: 'Parallax grain' },
      { value: 'aurora', label: 'Aurora' },
      { value: 'dots', label: 'Dot field' },
    ],
  },
  {
    key: 'btn',
    label: 'Button arrow hover',
    fallback: 'slide',
    options: [
      { value: 'slide', label: 'Slide' },
      { value: 'swap', label: 'Swap' },
      { value: 'fill', label: 'Bloom' },
      { value: 'diag', label: 'Diagonal' },
      { value: 'bounce', label: 'Bounce' },
      { value: 'grow', label: 'Grow' },
    ],
  },
];

export class DesignOptions {
  mount(): void {
    // The Figma arrow, for the "swap" hover.
    document.body.style.setProperty('--arrow', `url('${iconUrl('figma/btn-arrow-forward.svg')}')`);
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
    if (g.key === 'btn') document.body.dataset.btn = value;
    // Defer so listeners (mounted after this panel) are ready on first run.
    queueMicrotask(() =>
      window.dispatchEvent(new CustomEvent('design-option', { detail: { key: g.key, value } }))
    );
  }
}
