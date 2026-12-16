/**
 * Speed — "Greater speed from faster data" (Figma 413:25701)
 * ---------------------------------------------------------------------------
 * One pinned frame at the end of the AI page. It overlaps the last screen of the page, so the way IN is a scroll-driven
 * transition played over it: the page falls into black and the car pulls into focus from a close-up ("Zoom in" — chosen).
 *
 * Then: title + copy + buttons rise in, the board scrolls up inside the frame, and each stat draws its ring of tick marks
 * (or circles) while the number counts up. At the end the frame dissolves to white, where the INSIGHT section begins.
 * One scrubbed timeline, so it plays both ways. The board is laid out in Figma pixels (1600 × 1496) and scaled to width.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const UNIT = 0.88; // 1 timeline unit ≈ 88vh of scroll (same as the stats frame)
const BOARD_H = 1496;
const NS = 'http://www.w3.org/2000/svg';

export class Speed {
  private root!: HTMLElement;
  private stage!: HTMLElement;
  private pin!: HTMLElement;
  private tl: gsap.core.Timeline | null = null;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private resizeT = 0;

  mount(): void {
    const root = document.querySelector<HTMLElement>('#speed');
    if (!root) return;
    this.root = root;
    this.pin = root.querySelector<HTMLElement>('.speed__pin')!;
    this.stage = root.querySelector<HTMLElement>('.speed__stage')!;

    root.querySelectorAll<HTMLElement>('[data-ticks]').forEach((h) => this.buildTicks(h));
    this.build();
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
    const out = q('.speed__out');
    const lines = qa('.speed__line');
    const lead = q('.speed__lead');
    const ctas = [q('.speed__ctas')]; // the row, not the buttons: GSAP owns transforms on what it animates
    const stats = qa('.speed-stat');

    if (this.tl) {
      this.tl.scrollTrigger?.kill();
      this.tl.kill();
      this.tl = null;
    }
    const all = [reveal, zoom, board, veil, out, ...lines, lead, ...ctas];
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
    const TS = 1.05; // board starts to travel (while the copy is still arriving)
    const L = Math.max(0.9, (D / U) * 1.6); // …for this long
    const SA = TS + L * 0.25; // stats start drawing (all three are under way before the board stops)
    const OUT = TS + L + 0.7; // …and then HOLD here, all three on black, before the dissolve to white // stats are time-based, so the scroll only needs to bring them into view // dissolve to white (kept short: no long white scroll before INSIGHT)
    const T = OUT + 0.6;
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
    tl.fromTo(veil, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'sine.in' }, 0);
    tl.fromTo(
      zoom,
      { scale: 1.55, transformOrigin: '50% 50%', filter: 'blur(18px)' },
      { scale: 1, filter: 'blur(0px)', duration: TXD * 1.1, ease: 'power3.out' },
      0.2
    );
    tl.fromTo(reveal, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'sine.inOut' }, 0.2);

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

      // once reached, rings/circles draw and numbers count all the way up on their own (not tied to the scroll)
      let played = false;
      const play = (): void => {
        if (played) return;
        played = true;
        if (ticks.length) gsap.to(ticks, { strokeDashoffset: 0, opacity: 0.55, duration: 0.7, stagger: { each: 0.025 }, ease: 'power1.out' });
        if (circles.length) gsap.to(circles, { strokeDashoffset: 0, duration: 1.4, stagger: 0.25, ease: 'power2.inOut' });
        counters.forEach((c) => {
          const target = Number(c.dataset.count ?? '0');
          const o = { v: 0 };
          gsap.to(o, { v: target, duration: 1.3, ease: 'power2.out', onUpdate: () => (c.textContent = String(Math.round(o.v))) });
        });
      };
      tl.call(play, [], at);
      tl.to(num, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at + 0.1);
      tl.to(cap, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' }, at + 0.55);
    });

    // ---- 5 · dissolve to white (where INSIGHT begins) -------------------------------------------------------------
    tl.to(board, { opacity: 0, duration: 0.5, ease: 'sine.inOut' }, OUT);
    tl.to(out, { opacity: 1, duration: 0.6, ease: 'sine.inOut' }, OUT + 0.05);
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
