/**
 * Flow
 * ---------------------------------------------------------------------------
 * Behaviour for the light sections on the AI page (#flow):
 *   - parallax background options (set by [data-ambient], see DesignOptions):
 *       drift · veil · depth · breathe · ribbons
 *     All driven by one eased loop (the scroll position is smoothed, never
 *     snapped), so nothing jumps.
 *   - gentle scroll reveals
 *   - the "Innovation" accordion (one open at a time)
 *   - the industry carousel (arrows + progress line)
 *   - a soft tilt on the dashboard window
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { iconUrl } from '../utils/assets';

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export class Flow {
  private flow!: HTMLElement;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // pointer, normalised −0.5…0.5, smoothed
  private px = 0;
  private py = 0;
  private spx = 0;
  private spy = 0;

  private inView = false;
  private smoothY = window.scrollY;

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

  /** Content eases up into place as it enters. */
  private reveals(): void {
    const items = gsap.utils.toArray<HTMLElement>('#flow .rv');
    if (this.reduced) return;
    items.forEach((el) => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: 36 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.1,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        }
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

  // -- Parallax options -----------------------------------------------------

  private parallax(): void {
    const q = <T extends HTMLElement>(s: string): T | null => this.flow.querySelector<T>(s);
    const top = q<HTMLElement>('.flow__swoosh--top');
    const bottom = q<HTMLElement>('.flow__swoosh--bottom');
    const veilImg = q<HTMLElement>('.fx--veil img');
    const d1 = q<HTMLElement>('.fx--depth .d1');
    const d2 = q<HTMLElement>('.fx--depth .d2');
    const d3 = q<HTMLElement>('.fx--depth .d3');
    const breatheImg = q<HTMLElement>('.fx--breathe img');
    const ribbons = Array.from(this.flow.querySelectorAll<HTMLElement>('.rb'));
    const manage = document.querySelector<HTMLElement>('#manage');
    const stTop = q<HTMLElement>('.st-top');
    const stBot = q<HTMLElement>('.st-bot');
    const stWash = q<HTMLElement>('.st-wash');
    const w1 = q<HTMLElement>('.w1');
    const w2 = q<HTMLElement>('.w2');
    const w3 = q<HTMLElement>('.w3');
    const w4 = q<HTMLElement>('.w4');
    const grain = q<HTMLElement>('.flow__grain');
    const ss = (a: number, b: number, x: number): number => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };

    window.addEventListener(
      'pointermove',
      (e) => {
        this.px = e.clientX / window.innerWidth - 0.5;
        this.py = e.clientY / window.innerHeight - 0.5;
      },
      { passive: true }
    );
    new IntersectionObserver(
      ([entry]) => {
        this.inView = entry.isIntersecting;
      },
      { rootMargin: '25% 0px' }
    ).observe(this.flow);

    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      if (e.detail.key === 'bg') this.flow.dataset.ambient = e.detail.value;
    }) as EventListener);

    if (this.reduced) return;

    const tick = (): void => {
      requestAnimationFrame(tick);
      if (!this.inView) return;

      // Smooth the scroll itself — this is what removes the jumpiness.
      this.smoothY += (window.scrollY - this.smoothY) * 0.07;
      this.spx += (this.px - this.spx) * 0.05;
      this.spy += (this.py - this.spy) * 0.05;

      const vh = window.innerHeight;
      const flowTop = this.flow.getBoundingClientRect().top + window.scrollY;
      const s = this.smoothY - flowTop; // px scrolled into the flow (negative before it)
      const mode = this.flow.dataset.ambient;

      // Still modes: nothing moves with the scroll — only opacity changes, as one slow arc
      // across the light area (full grain → white by the middle → full grain again).
      const p = clamp(s / Math.max(1, this.flow.offsetHeight - vh), 0, 1);
      let grainStrength = 1;
      if ((mode === 'fade' || mode === 'alive') && stTop && stBot) {
        const a = 1 - ss(0, 0.5, p);
        const b = ss(0.5, 1, p);
        stTop.style.opacity = a.toFixed(3);
        stBot.style.opacity = b.toFixed(3);
        grainStrength = Math.max(a, b);
      }
      if (mode === 'wash' && stTop && stBot && stWash) {
        const bell = clamp(Math.sin(Math.PI * p) * 1.25, 0, 1);
        stTop.style.opacity = p < 0.5 ? '1' : '0';
        stBot.style.opacity = p < 0.5 ? '0' : '1';
        stWash.style.opacity = bell.toFixed(3);
        grainStrength = 1 - bell;
      }
      if (mode === 'weave' && w1 && w2 && w3 && w4) {
        const a1 = 1 - ss(0, 0.42, p);
        const a3 = (1 - ss(0.12, 0.55, p)) * 0.8;
        const a2 = ss(0.5, 0.92, p);
        const a4 = ss(0.58, 1, p) * 0.8;
        w1.style.opacity = a1.toFixed(3);
        w3.style.opacity = a3.toFixed(3);
        w2.style.opacity = a2.toFixed(3);
        w4.style.opacity = a4.toFixed(3);
        grainStrength = Math.max(a1, a2, a3, a4);
      }
      if (grain) {
        const still = mode === 'fade' || mode === 'alive' || mode === 'wash' || mode === 'weave';
        grain.style.opacity = still ? (0.16 * grainStrength).toFixed(3) : '';
      }

      // Bottom grain: eases into place as "Manage" arrives (all modes).
      if (bottom && manage) {
        const mTop = manage.getBoundingClientRect().top + window.scrollY;
        const p = clamp((this.smoothY + vh - mTop) / (vh + manage.offsetHeight), 0, 1);
        bottom.style.transform = `translate3d(0, ${(-0.7 * vh * (1 - p)).toFixed(1)}px, 0)`;
      }

      if (mode === 'drift' && top) {
        // Hangs around: drifts at ~40% of the page's speed.
        const y = 0.4 * Math.max(0, s + vh);
        top.style.transform = `translate3d(${(this.spx * -14).toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }

      if (mode === 'veil' && veilImg) {
        const o = clamp(1 - (s + 0.15 * vh) / (3.4 * vh), 0, 1);
        veilImg.style.opacity = (0.9 * o).toFixed(3);
        veilImg.style.transform = `translate3d(0, ${(-0.1 * Math.max(0, s)).toFixed(1)}px, 0)`;
      }

      if (mode === 'depth' && d1 && d2 && d3) {
        const m = Math.max(0, s);
        d1.style.transform = `translate3d(${(this.spx * -30).toFixed(1)}px, ${(-0.1 * m + this.spy * -14).toFixed(1)}px, 0)`;
        d2.style.transform = `scaleX(-1) translate3d(${(this.spx * 46).toFixed(1)}px, ${(-0.22 * m + this.spy * -22).toFixed(1)}px, 0)`;
        d3.style.transform = `translate3d(${(this.spx * -70).toFixed(1)}px, ${(-0.38 * m + this.spy * -34).toFixed(1)}px, 0)`;
      }

      if (mode === 'breathe' && breatheImg) {
        const m = Math.max(0, s);
        const sc = 1 + Math.min(0.35, m * 0.00013);
        breatheImg.style.transform = `translate3d(${(this.spx * -20).toFixed(1)}px, 0, 0) scale(${sc.toFixed(4)}) rotate(${(m * 0.0014).toFixed(3)}deg)`;
        breatheImg.style.opacity = (0.15 + 0.7 * clamp(1 - m / (4 * vh), 0, 1)).toFixed(3);
      }

      if (mode === 'ribbons') {
        ribbons.forEach((r, i) => {
          const dir = i % 2 === 0 ? 1 : -1;
          const y = dir * s * 0.1;
          const x = Math.sin(s / 800 + i * 1.7) * 36 + this.spx * 18 * dir;
          const flip = i % 2 === 1 ? 'scaleX(-1) ' : '';
          r.style.transform = `${flip}translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        });
      }
    };
    requestAnimationFrame(tick);
  }
}
