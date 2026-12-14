/**
 * Flow
 * ---------------------------------------------------------------------------
 * Behaviour for the light sections on the AI page (#flow):
 *   - ambient background: parallax grain (default), aurora, or a cursor-reactive
 *     dot field — switched by [data-ambient] (see DesignOptions)
 *   - gentle scroll reveals
 *   - the "Innovation" accordion (one open at a time)
 *   - the industry carousel (arrows + progress line)
 *   - a soft tilt on the dashboard window
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { iconUrl } from '../utils/assets';

export class Flow {
  private flow!: HTMLElement;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // pointer (viewport px), smoothed
  private mx = window.innerWidth / 2;
  private my = window.innerHeight * 0.4;
  private sx = this.mx;
  private sy = this.my;

  private inView = false;

  mount(): void {
    const flow = document.querySelector<HTMLElement>('#flow');
    if (!flow) return;
    this.flow = flow;
    // The Figma arrow, used by the button "swap" hover.
    document.body.style.setProperty('--arrow', `url('${iconUrl('figma/btn-arrow-forward.svg')}')`);

    this.parallax();
    this.reveals();
    this.accordion();
    this.carousel();
    this.windowTilt();
    this.ambient();
  }

  /** The grainy swoosh drifts slower than the page, so it "hangs around". */
  private parallax(): void {
    if (this.reduced) return;
    const top = this.flow.querySelector<HTMLElement>('.flow__swoosh--top');
    const bottom = this.flow.querySelector<HTMLElement>('.flow__swoosh--bottom');
    const vh = (): number => window.innerHeight;
    if (top) {
      gsap.fromTo(
        top,
        { y: 0 },
        {
          y: () => vh() * 0.9,
          ease: 'none',
          scrollTrigger: {
            trigger: this.flow,
            start: 'top bottom',
            end: () => `+=${Math.round(vh() * 2.4)}`,
            scrub: 2.5, // softer catch-up: less jumpy
            invalidateOnRefresh: true,
          },
        }
      );
    }
    if (bottom) {
      gsap.fromTo(
        bottom,
        { y: () => -vh() * 0.7 },
        {
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '#manage',
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 2.5, // softer catch-up: less jumpy
            invalidateOnRefresh: true,
          },
        }
      );
    }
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

  // -- Ambient modes --------------------------------------------------------

  private ambient(): void {
    window.addEventListener(
      'pointermove',
      (e) => {
        this.mx = e.clientX;
        this.my = e.clientY;
      },
      { passive: true }
    );
    new IntersectionObserver(
      ([entry]) => {
        this.inView = entry.isIntersecting;
      },
      { rootMargin: '10% 0px' }
    ).observe(this.flow);

    const canvas = this.flow.querySelector<HTMLCanvasElement>('.amb--dots');
    const ctx = canvas?.getContext('2d') ?? null;
    let dpr = 1;
    const size = (): void => {
      if (!canvas) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    size();
    window.addEventListener('resize', size);

    const GAP = 30;
    const tick = (t: number): void => {
      requestAnimationFrame(tick);
      if (!this.inView) return;
      this.sx += (this.mx - this.sx) * 0.08;
      this.sy += (this.my - this.sy) * 0.08;
      const mode = this.flow.dataset.ambient;

      if (mode === 'aurora') {
        const el = this.flow.querySelector<HTMLElement>('.amb--aurora');
        el?.style.setProperty('--mx', `${this.sx}px`);
        el?.style.setProperty('--my', `${this.sy}px`);
        const blob = this.flow.querySelector<HTMLElement>('.blob--cursor');
        blob?.style.setProperty('--mx', `${this.sx}px`);
        blob?.style.setProperty('--my', `${this.sy}px`);
      }

      if (mode === 'dots' && ctx && canvas) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const R = 190;
        const off = (window.scrollY * 0.35) % GAP; // dots drift with scroll
        for (let y = -GAP + off; y < h + GAP; y += GAP) {
          for (let x = 0; x < w + GAP; x += GAP) {
            const dx = x - this.sx;
            const dy = y - this.sy;
            const d = Math.sqrt(dx * dx + dy * dy);
            const near = Math.max(0, 1 - d / R);
            const wave = 0.5 + 0.5 * Math.sin(t / 1400 + x * 0.012 + y * 0.01);
            const a = 0.1 + wave * 0.07 + near * near * 0.7;
            const r = 1.1 + near * 2.6;
            ctx.fillStyle = near > 0.02 ? `rgba(${Math.round(70 + near * 53)},${Math.round(90 - near * 50)},${Math.round(170 + near * 85)},${a})` : `rgba(70,95,150,${a})`;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };
    requestAnimationFrame(tick);

    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      if (e.detail.key === 'bg') this.flow.dataset.ambient = e.detail.value;
    }) as EventListener);
  }
}
