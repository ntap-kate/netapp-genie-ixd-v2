/**
 * Page motion — "Calm"
 * ---------------------------------------------------------------------------
 * One set of tokens that every "arrive on the page" animation reads — the hero's on-load, the light sections'
 * scroll reveals, the Limitless AI blocks — so the whole page moves with one personality: a gentle rise, nothing blurred,
 * unhurried but never slow.
 */
export interface MotionTokens {
  y: number;
  dur: number;
  ease: string;
  stagger: number;
  /** the hero's headline words */
  words: { y: number; blur: number; dur: number; stagger: number };
}

const CALM: MotionTokens = { y: 24, dur: 1.1, ease: 'power2.out', stagger: 0.1, words: { y: 30, blur: 10, dur: 1.3, stagger: 0.085 } };

export function motion(): MotionTokens {
  return CALM;
}

/** Wraps each word in an inline-block span (so it can rise on its own); returns the spans. */
export function splitIntoWords(el: HTMLElement): HTMLElement[] {
  const text = (el.textContent ?? '').trim();
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const out: HTMLElement[] = [];
  text.split(' ').forEach((w, i, arr) => {
    const s = document.createElement('span');
    s.className = 'hero-word';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = w;
    el.appendChild(s);
    out.push(s);
    if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return out;
}
