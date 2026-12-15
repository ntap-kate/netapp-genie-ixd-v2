/**
 * Transitions
 * ---------------------------------------------------------------------------
 * Shared "reveal" styles for the two big background changes on the AI page
 * (dark → light after the statements, light → dark into Limitless AI).
 *
 *   soft    the current slow parallax crossfade (built inline by each component)
 *   wipe    a hard-edged sheet slides up and replaces the old background (cyan hairline on its edge)
 *   blinds  eight horizontal strips open, hard edges — it reads as lines
 *   diag    a hard diagonal edge sweeps across
 *   iris    a circle opens from the middle, hard edge
 *   cut     an instant replace (one quick beat), no in-between
 *
 * Every hard style is a scrubbed tween on the INCOMING layer, so it follows the scroll
 * both ways. `readTx()` gives the saved choice; the Design options panel changes it live.
 */
import gsap from 'gsap';

export type TxMode = 'soft' | 'wipe' | 'blinds' | 'diag' | 'iris' | 'cut';

const MODES: TxMode[] = ['soft', 'wipe', 'blinds', 'diag', 'iris', 'cut'];

export function readTx(): TxMode {
  const v = new URLSearchParams(window.location.search).get('tx') ?? localStorage.getItem('opt-tx') ?? 'soft';
  return (MODES as string[]).includes(v) ? (v as TxMode) : 'soft';
}

/** Puts an incoming layer back to a neutral state before a style is (re)applied. */
export function resetReveal(el: HTMLElement): void {
  el.classList.remove('tx-blinds', 'tx-edge');
  gsap.set(el, { clearProps: 'transform,clipPath,webkitClipPath,maskImage,webkitMaskImage' });
  el.style.removeProperty('--bw');
  el.style.clipPath = '';
  el.style.setProperty('-webkit-clip-path', '');
}

/** Adds a hard reveal of `el` (the incoming layer) to `tl`, starting at `at`, lasting `dur`. */
export function hardReveal(tl: gsap.core.Timeline, mode: Exclude<TxMode, 'soft'>, el: HTMLElement, at: number, dur: number): void {
  resetReveal(el);
  gsap.set(el, { autoAlpha: 1 });

  switch (mode) {
    case 'wipe':
      el.classList.add('tx-edge');
      gsap.set(el, { yPercent: 100 });
      tl.to(el, { yPercent: 0, duration: dur, ease: 'power2.inOut' }, at);
      break;

    case 'blinds':
      el.classList.add('tx-blinds');
      gsap.set(el, { '--bw': 0 });
      tl.to(el, { '--bw': 12.5, duration: dur, ease: 'power1.inOut' }, at);
      break;

    case 'diag': {
      const o = { t: 0 };
      const apply = (t: number): void => {
        const left = 125 - t * 150;
        const right = 100 - t * 150;
        const v = `polygon(0% ${left}%, 100% ${right}%, 100% 160%, 0% 160%)`;
        el.style.clipPath = v;
        el.style.setProperty('-webkit-clip-path', v);
      };
      apply(0);
      tl.to(o, { t: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => apply(o.t) }, at);
      break;
    }

    case 'iris':
      gsap.set(el, { clipPath: 'circle(0% at 50% 58%)' });
      tl.to(el, { clipPath: 'circle(80% at 50% 58%)', duration: dur, ease: 'power2.inOut' }, at);
      break;

    case 'cut':
      gsap.set(el, { autoAlpha: 0 });
      tl.to(el, { autoAlpha: 1, duration: 0.03, ease: 'none' }, at + dur * 0.45);
      break;
  }
}
