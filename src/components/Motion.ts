/**
 * Motion themes
 * ---------------------------------------------------------------------------
 * One set of tokens that every "arrive on the page" animation reads — the hero's on-load, the light sections'
 * scroll reveals, the Limitless AI blocks — so the whole page moves with one personality. All are subtle; they
 * differ in distance, speed, softness and how text arrives.
 *
 *   calm     (default) gentle rise, 1.1s, nothing blurred
 *   float    slower and softer: a short drift up out of a light blur; photos settle in from a hair larger
 *   crisp    quick and tight: small rise, 0.7s, tight staggers — feels responsive
 *   cascade  headings arrive word by word (a mask-like rise), everything else follows in a slow stagger
 *
 * The theme is chosen in the Design options panel (it reloads the page to apply) or with ?motion=float.
 */
export type MotionTheme = 'calm' | 'float' | 'crisp' | 'cascade';

export interface MotionTokens {
  y: number;
  dur: number;
  ease: string;
  blur: number;
  stagger: number;
  imgScale: number;
  /** split headings into words and rise them one by one */
  split: boolean;
  /** the hero's headline words */
  words: { y: number; blur: number; dur: number; stagger: number };
}

const THEMES: Record<MotionTheme, MotionTokens> = {
  calm: { y: 24, dur: 1.1, ease: 'power2.out', blur: 0, stagger: 0.1, imgScale: 1, split: false, words: { y: 30, blur: 10, dur: 1.3, stagger: 0.085 } },
  float: { y: 16, dur: 1.5, ease: 'sine.out', blur: 6, stagger: 0.14, imgScale: 1.05, split: false, words: { y: 18, blur: 14, dur: 1.8, stagger: 0.11 } },
  crisp: { y: 12, dur: 0.7, ease: 'power3.out', blur: 0, stagger: 0.05, imgScale: 1, split: false, words: { y: 16, blur: 0, dur: 0.8, stagger: 0.05 } },
  cascade: { y: 20, dur: 1.0, ease: 'expo.out', blur: 0, stagger: 0.16, imgScale: 1, split: true, words: { y: 40, blur: 0, dur: 1.1, stagger: 0.12 } },
};

export function readMotionTheme(): MotionTheme {
  const v = new URLSearchParams(window.location.search).get('motion') ?? localStorage.getItem('opt-motion') ?? 'calm';
  return (v in THEMES ? v : 'calm') as MotionTheme;
}

export function motion(): MotionTokens {
  return THEMES[readMotionTheme()];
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
