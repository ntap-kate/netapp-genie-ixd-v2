/**
 * Transitions
 * ---------------------------------------------------------------------------
 * Shared "reveal" styles for the two big background changes on the AI page
 * (dark → light after the statements, light → dark into Limitless AI).
 *
 *   soft    the current slow parallax crossfade (built inline by each component)
 *   wipe    a hard-edged sheet slides up and replaces the old background (cyan hairline on its edge)
 *   pan    (Manage → stats → Limitless only) the old layer slides out to the left as the new one arrives from the right
 *   cut     an instant replace (one quick beat), no in-between
 *
 * Every hard style is a scrubbed tween on the INCOMING layer, so it follows the scroll
 * both ways. `readTx()` gives the saved choice; the Design options panel changes it live.
 */
import gsap from 'gsap';

export type TxMode = 'soft' | 'wipe' | 'cut' | 'pan';

const MODES: TxMode[] = ['soft', 'wipe', 'cut', 'pan'];

/** `key` is 'tx' for dark → light (Welcome) and 'txo' for light → dark (Limitless AI). */
export function readTx(key: 'tx' | 'txo' = 'tx'): TxMode {
  const v = new URLSearchParams(window.location.search).get(key) ?? localStorage.getItem(`opt-${key}`) ?? 'soft';
  return (MODES as string[]).includes(v) ? (v as TxMode) : 'soft';
}

/** Puts an incoming layer back to a neutral state before a style is (re)applied. */
export function resetReveal(el: HTMLElement): void {
  el.classList.remove('tx-edge');
    gsap.set(el, { clearProps: 'transform,clipPath,webkitClipPath,maskImage,webkitMaskImage' });
  el.style.clipPath = '';
  el.style.setProperty('-webkit-clip-path', '');
}

/** Adds a hard reveal of `el` (the incoming layer) to `tl`, starting at `at`, lasting `dur`. */
export function hardReveal(tl: gsap.core.Timeline, mode: Exclude<TxMode, 'soft' | 'pan'>, el: HTMLElement, at: number, dur: number): void {
  resetReveal(el);
  gsap.set(el, { autoAlpha: 1 });

  switch (mode) {
    case 'wipe':
      el.classList.add('tx-edge');
      gsap.set(el, { yPercent: 100 });
      tl.to(el, { yPercent: 0, duration: dur, ease: 'power2.inOut' }, at);
      break;

    case 'cut':
      gsap.set(el, { autoAlpha: 0 });
      tl.to(el, { autoAlpha: 1, duration: 0.03, ease: 'none' }, at + dur * 0.45);
      break;
  }
}
