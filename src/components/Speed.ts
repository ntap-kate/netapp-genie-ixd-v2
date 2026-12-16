/**
 * Speed — "Greater speed from faster data" (Figma 413:25701)
 * ---------------------------------------------------------------------------
 * One pinned frame at the end of the AI page. It overlaps the last screen of the page, so the way IN is a scroll-driven
 * transition played over it. Style (panel: "Into Greater speed"):
 *
 *   streak    a cyan speed line sweeps across and the car is revealed behind it, on a slant
 *   iris      the car opens from the centre like a lens
 *   shutters  black blinds slam up one after another, then the car fades in
 *   zoom      the page falls into black and the car pulls into focus from a close-up
 *
 * Then: title + copy + buttons rise in, the board scrolls up inside the frame, and each stat draws its ring of tick marks
 * (or circles) while the number counts up. At the end the frame dissolves to white, where the INSIGHT section begins.
 * One scrubbed timeline, so it plays both ways. The board is laid out in Figma pixels (1600 × 1496) and scaled to width.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export type SpeedTx = 'streak' | 'iris' | 'shutters' | 'zoom';
const MODES: SpeedTx[] = ['streak', 'iris', 'shutters', 'zoom'];

export function readSpx(): SpeedTx {
  const v = new URLSearchParams(window.location.search).get('spx') ?? localStorage.getItem('opt-spx') ?? 'streak';
  return (MODES as string[]).includes(v) ? (v as SpeedTx) : 'streak';
}

const UNIT = 0.88; // 1 timeline unit ≈ 88vh of scroll (same as the stats frame)
const BOARD_H = 1496;
const NS = 'http://www.w3.org/2000/svg';
const COLS = 10;

export class Speed {
  private root!: HTMLElement;
  private stage!: HTMLElement;
  private pin!: HTMLElement;
  private tl: gsap.core.Timeline | null = null;
  private mode: SpeedTx = 'streak';
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private resizeT = 0;

  mount(): void {
    const root = document.querySelector<HTMLElement>('#speed');
    if (!root) return;
    this.root = root;
    this.pin = root.querySelector<HTMLElement>('.speed__pin')!;
    this.stage = root.querySelector<HTMLElement>('.speed__stage')!;
    this.mode = readSpx();

    root.querySelectorAll<HTMLElement>('[data-ticks]').forEach((h) => this.buildTicks(h));
    const cols = root.querySelector<HTMLElement>('.speed__cols')!;
    for (let i = 0; i < COLS; i++) cols.appendChild(document.createElement('i'));

    this.build();
    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      if (e.detail.key !== 'spx') return;
      this.mode = e.detail.value as SpeedTx;
      this.build();
      ScrollTrigger.refresh();
    }) as EventListener);
    window.addEventListener('resize', () => {
      window.clearTimeout(this.resizeT);
      this.resizeT = window.setTimeout(() => {
        this.build();
        ScrollTrigger.refresh();
      }, 250);
    });
  }

  /** Ring of tick marks (Figma "Ellipse 6/7": 253px, 1.75px ticks every ~17.6px, 23px long, 27% white). */
  private buildTicks(host: HTMLElement): void {
    const size = 276;
    const c = size / 2;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    const N = 45;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', (c + cos * 115).toFixed(2));
      line.setAttribute('y1', (c + sin * 115).toFixed(2));
      line.setAttribute('x2', (c + cos * 138).toFixed(2));
      line.setAttribute('y2', (c + sin * 138).toFixed(2));
      line.setAttribute('stroke', '#fff');
      line.setAttribute('stroke-width', '1.75');
      line.setAttribute('stroke-dasharray', '23 23');
      line.setAttribute('class', 'tick');
      svg.appendChild(line);
    }
    host.appendChild(svg);
  }

  private build(): void {
    const root = this.root;
    const q = <E extends HTMLElement>(s: string): E => root.querySelector<E>(s)!;
    const qa = <E extends HTMLElement>(s: string): E[] => Array.from(root.querySelectorAll<E>(s));
    const reveal = q('.speed__reveal');
    const zoom = q('.speed__zoom');
    const board = q('.speed__board');
    const veil = q('.speed__veil');
    const cols = qa('.speed__cols i');
    const streak = q('.speed__streak');
    const out = q('.speed__out');
    const lines = qa('.speed__line');
    const lead = q('.speed__lead');
    const ctas = qa('.speed-btn');
    const stats = qa('.speed-stat');

    if (this.tl) {
      this.tl.scrollTrigger?.kill();
      this.tl.kill();
      this.tl = null;
    }
    const all = [reveal, zoom, board, veil, streak, out, ...cols, ...lines, lead, ...ctas];
    gsap.set(all, { clearProps: 'all' });
    reveal.style.clipPath = '';
    stats.forEach((s) => gsap.set(s.querySelectorAll('*'), { clearProps: 'transform,opacity,visibility,strokeDashoffset' }));

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = vw / 1600;
    const D = Math.max(0, BOARD_H * s - vh); // how far the board scrolls up inside the frame
    const U = UNIT * vh;
    gsap.set(board, { scale: s, transformOrigin: '0 0' });

    if (this.reduced) {
      this.pin.style.height = 'auto';
      this.pin.style.marginTop = '0';
      this.stage.style.position = 'relative';
      this.stage.style.height = `${BOARD_H * s}px`;
      gsap.set(reveal, { autoAlpha: 1 });
      stats.forEach((st) => this.setFinal(st));
      return;
    }

    // ---- timeline layout (units) ----
    const TXD = 1.0; // the way in
    const TS = 1.75; // board starts to travel
    const L = Math.max(0.9, (D / U) * 1.6); // …for this long
    const SA = TS + L * 0.4; // stats start drawing
    const STATS_END = SA + 0.5 + 1.2;
    const OUT = Math.max(TS + L, STATS_END) + 0.5; // dissolve to white
    const T = OUT + 0.65;
    this.pin.style.height = `${vh + T * U}px`;

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: this.pin,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.4,
        onUpdate: (self) => {
          this.root.dataset.navTheme = self.progress * T >= OUT + 0.3 ? 'light' : 'dark';
        },
      },
    });
    tl.set({}, {}, T);
    this.tl = tl;

    // ---- 1 · the way in -------------------------------------------------------------------------------------------
    gsap.set(reveal, { autoAlpha: 0 });
    const mode = this.mode;
    if (mode === 'streak') {
      const sk = Math.min(0.2 * vw, 0.45 * vh * 1.6);
      const ang = (Math.atan(sk / vh) * 180) / Math.PI;
      const len = Math.hypot(sk, vh);
      gsap.set(streak, { height: len, rotation: ang });
      const o = { a: 0 };
      const apply = (): void => {
        const e = o.a * (vw + sk);
        reveal.style.clipPath = `polygon(0px 0px, ${e}px 0px, ${e - sk}px ${vh}px, 0px ${vh}px)`;
        gsap.set(streak, { x: e, opacity: o.a > 0.003 && o.a < 0.997 ? 1 : 0 });
      };
      apply();
      tl.set(reveal, { autoAlpha: 1 }, 0.001);
      tl.to(o, { a: 1, duration: TXD * 0.8, ease: 'power2.inOut', onUpdate: apply }, 0);
      tl.fromTo(zoom, { scale: 1.1, transformOrigin: '50% 50%' }, { scale: 1, duration: TXD * 1.1, ease: 'power2.out' }, 0);
    } else if (mode === 'iris') {
      const R = Math.hypot(vw, vh) / 2 + 20;
      const o = { a: 0 };
      const apply = (): void => {
        reveal.style.clipPath = `circle(${o.a * R}px at 50% 50%)`;
      };
      apply();
      tl.set(reveal, { autoAlpha: 1 }, 0.001);
      tl.to(o, { a: 1, duration: TXD * 0.9, ease: 'power2.inOut', onUpdate: apply }, 0);
      tl.fromTo(zoom, { scale: 1.22, transformOrigin: '50% 50%' }, { scale: 1, duration: TXD * 1.2, ease: 'power2.out' }, 0);
    } else if (mode === 'shutters') {
      tl.to(cols, { scaleY: 1, duration: 0.45, ease: 'power3.in', stagger: { each: 0.05, from: 'edges' } }, 0);
      tl.set(reveal, { autoAlpha: 0 }, 0);
      tl.fromTo(reveal, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'sine.inOut' }, 0.62);
      tl.fromTo(zoom, { scale: 1.06, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.9, ease: 'power2.out' }, 0.6);
    } else {
      tl.fromTo(veil, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'sine.in' }, 0);
      tl.fromTo(
        zoom,
        { scale: 1.55, transformOrigin: '50% 50%', filter: 'blur(18px)' },
        { scale: 1, filter: 'blur(0px)', duration: TXD * 1.1, ease: 'power3.out' },
        0.2
      );
      tl.fromTo(reveal, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'sine.inOut' }, 0.2);
    }

    // ---- 2 · title, copy, buttons rise in ---------------------------------------------------------------------------
    const rise = TXD * 0.55;
    gsap.set([...lines, lead, ...ctas], { autoAlpha: 0, y: 34 });
    tl.to(lines, { autoAlpha: 1, y: 0, duration: 0.75, stagger: 0.14, ease: 'sine.out' }, rise);
    tl.to(lead, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'sine.out' }, rise + 0.35);
    tl.to(ctas, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.1, ease: 'sine.out' }, rise + 0.5);

    // ---- 3 · the board scrolls up inside the frame ----------------------------------------------------------------
    if (D > 0) tl.to(board, { y: -D, duration: L, ease: 'none' }, TS);

    // ---- 4 · stats: rings/circles draw in, numbers count up -------------------------------------------------------
    stats.forEach((st, k) => {
      const at = SA + k * 0.28;
      const ticks = st.querySelectorAll<SVGLineElement>('.tick');
      const circles = st.querySelectorAll<SVGCircleElement>('.speed-stat__circles circle');
      const num = st.querySelector<HTMLElement>('.speed-stat__n')!;
      const cap = st.querySelector<HTMLElement>('.speed-stat__cap')!;
      const counters = Array.from(st.querySelectorAll<HTMLElement>('[data-count]'));

      gsap.set(num, { autoAlpha: 0, y: 24 });
      gsap.set(cap, { autoAlpha: 0, y: 18 });
      counters.forEach((c) => (c.textContent = '0'));
      if (ticks.length) gsap.set(ticks, { strokeDashoffset: 23, opacity: 0 });
      if (circles.length) gsap.set(circles, { strokeDashoffset: 1 });

      // the ring draws outward, clockwise from the top
      if (ticks.length) {
        tl.to(
          ticks,
          { strokeDashoffset: 0, opacity: 0.55, duration: 0.3, stagger: { each: 0.014 }, ease: 'power1.out' },
          at
        );
      }
      // the two circles trace themselves, one after the other
      if (circles.length) {
        tl.to(circles, { strokeDashoffset: 0, duration: 0.9, stagger: 0.18, ease: 'power2.inOut' }, at);
      }
      // the number counts up (ease-out), then settles
      tl.to(num, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at + 0.15);
      counters.forEach((c) => {
        const target = Number(c.dataset.count ?? '0');
        const o = { v: 0 };
        tl.to(o, { v: target, duration: 0.95, ease: 'power2.out', onUpdate: () => (c.textContent = String(Math.round(o.v))) }, at + 0.2);
      });
      tl.to(cap, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' }, at + 0.55);
    });

    // ---- 5 · dissolve to white (where INSIGHT begins) -------------------------------------------------------------
    tl.to(board, { opacity: 0, duration: 0.4, ease: 'sine.in' }, OUT);
    tl.to(out, { opacity: 1, duration: 0.55, ease: 'sine.inOut' }, OUT + 0.15);
  }

  /** End state for reduced motion. */
  private setFinal(st: HTMLElement): void {
    st.querySelectorAll<HTMLElement>('[data-count]').forEach((c) => (c.textContent = c.dataset.count ?? ''));
    st.querySelectorAll<SVGLineElement>('.tick').forEach((t) => {
      t.style.strokeDashoffset = '0';
      t.style.opacity = '0.55';
    });
    st.querySelectorAll<SVGCircleElement>('.speed-stat__circles circle').forEach((c) => (c.style.strokeDashoffset = '0'));
  }
}
