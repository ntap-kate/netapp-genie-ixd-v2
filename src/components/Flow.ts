/**
 * Flow
 * ---------------------------------------------------------------------------
 * Behaviour for the light sections on the AI page (#flow):
 *   - the still backgrounds (set by [data-ambient], see DesignOptions): the grain stays put and only its opacity
 *     changes — grain → white by the middle of the light area → grain again. No scroll-linked movement.
 *   - gentle scroll reveals
 *   - the "Innovation" accordion (one open at a time)
 *   - the industry carousel (arrows + progress line)
 *   - a soft tilt on the dashboard window
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { iconUrl } from '../utils/assets';
import { motion } from './Motion';
import { outroState } from './Outro';

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export class Flow {
  private flow!: HTMLElement;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  mount(): void {
    const flow = document.querySelector<HTMLElement>('#flow');
    if (!flow) return;
    this.flow = flow;
    // The Figma arrow, used by the button "swap" hover and the link arrows.
    document.body.style.setProperty('--arrow', `url('${iconUrl('figma/btn-arrow-forward.svg')}')`);

    document.body.style.setProperty('--arrow-white', `url('${iconUrl('figma/btn-arrow-forward-white.svg')}')`);
    this.reveals();
    this.accordion();
    this.carousel();
    this.windowTilt();
    this.parallax();
  }

  /** Content eases up into place as it enters the screen (the page's "Calm" motion). */
  private reveals(): void {
    const items = gsap.utils.toArray<HTMLElement>('#flow .rv');
    if (this.reduced) return;
    const m = motion();
    items.forEach((el) => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: m.y },
        { autoAlpha: 1, y: 0, duration: m.dur, ease: m.ease, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }
      );
    });
  }

  /** Light accordion — same feel as the intro one. */
  private accordion(): void {
    const items = Array.from(document.querySelectorAll<HTMLElement>('[data-lacc] .lacc__item'));
    items.forEach((item) => {
      const head = item.querySelector<HTMLButtonElement>('.lacc__head');
      head?.addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        items.forEach((o) => {
          o.classList.remove('is-open');
          o.querySelector('.lacc__head')?.setAttribute('aria-expanded', 'false');
        });
        if (open) {
          item.classList.add('is-open');
          head.setAttribute('aria-expanded', 'true');
        }
        window.setTimeout(() => ScrollTrigger.refresh(), 800);
      });
    });
  }

  private carousel(): void {
    const track = document.querySelector<HTMLElement>('[data-ind-track]');
    const bar = document.querySelector<HTMLElement>('[data-ind-bar]');
    const prev = document.querySelector<HTMLButtonElement>('[data-ind="prev"]');
    const next = document.querySelector<HTMLButtonElement>('[data-ind="next"]');
    if (!track || !bar) return;

    const step = (): number => {
      const card = track.querySelector<HTMLElement>('.ind-card');
      return (card?.offsetWidth ?? 380) + 35;
    };
    const update = (): void => {
      const max = track.scrollWidth - track.clientWidth;
      const w = (track.clientWidth / track.scrollWidth) * 100;
      const left = max > 0 ? (track.scrollLeft / max) * (100 - w) : 0;
      bar.style.width = `${w}%`;
      bar.style.left = `${left}%`;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    };
    prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /** Dashboard window tilts a few degrees toward the pointer. */
  private windowTilt(): void {
    const box = document.querySelector<HTMLElement>('.platform-visual');
    const win = box?.querySelector<HTMLElement>('.platform-visual__window');
    if (!box || !win || this.reduced) return;
    box.addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      win.style.setProperty('--ty', `${(nx * 6).toFixed(2)}deg`);
      win.style.setProperty('--tx', `${(-ny * 5).toFixed(2)}deg`);
    });
    box.addEventListener('pointerleave', () => {
      win.style.setProperty('--ty', '0deg');
      win.style.setProperty('--tx', '0deg');
    });
  }

  // -- Still backgrounds -----------------------------------------------------
  //
  // Nothing here moves with the scroll. The grain stays where it is; only its opacity changes,
  // as one slow arc across the light area (full grain → white by the middle → full grain again).
  // The progress value is eased, so any change in page height glides instead of jumping.

  private parallax(): void {
    const q = <T extends HTMLElement>(s: string): T | null => document.querySelector<T>(s);
    const ambient = q<HTMLElement>('.flow__ambient');
    const stTop = q<HTMLElement>('.st-top');
    const stBlue = q<HTMLElement>('.st-blue');
    const grain = this.flow.querySelector<HTMLElement>('.flow__grain');
    const ss = (a: number, b: number, x: number): number => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };

    let sp = -1; // eased progress
    const tick = (): void => {
      requestAnimationFrame(tick);
      if (!ambient) return;
      const vh = window.innerHeight;
      const r = this.flow.getBoundingClientRect();

      // The layer fades in as the light page arrives; it stays through the handover to the pink stats and fades out in
      // step with the Limitless frame's own blue (see Outro.ts), so there is never a white moment in between.
      const vis = clamp((vh * 0.35 - r.top) / (vh * 0.35), 0, 1) * (1 - clamp(outroState.t / 0.35, 0, 1));
      ambient.style.opacity = vis.toFixed(3);
      if (vis <= 0.001) return;

      const target = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      sp = sp < 0 ? target : sp + (target - sp) * 0.08;
      const p = sp;
      // Still fade: the textured blue fades to clean white by the middle of the light area, then the SAME blue (the swoosh
      // + a blue wash, matching "One platform") comes back and holds through "Manage and optimize".
      let grainStrength = 1;
      if (stTop && stBlue) {
        const a = 1 - ss(0, 0.5, p);
        const r2 = ss(0.52, 0.78, p);
        stTop.style.opacity = Math.max(a, 0.85 * r2).toFixed(3);
        stBlue.style.opacity = r2.toFixed(3);
        grainStrength = Math.max(a, r2);
      }
      if (grain) grain.style.opacity = (0.16 * grainStrength).toFixed(3);
    };
    requestAnimationFrame(tick);
  }
}
