/**
 * Outro — the stats, then Limitless AI
 * ---------------------------------------------------------------------------
 * One pinned frame at the end of the light page, three movements:
 *
 *   1. The light page changes to the pink/crimson stats background (soft fade or a hard style,
 *      chosen in the Design options panel as "Light → dark").
 *   2. Three stats (1+ EB · 4TB/S · 99%; Figma 401:15755) travel SIDEWAYS — each slide comes in from the right and
 *      leaves to the left, so it feels like moving along the page rather than down it. As each arrives its number
 *      counts up and the ring of tick marks around it draws in, clockwise, with a thin outer circle tracing
 *      behind. The rail + counter along the top fill 1/3 → 3/3, like the other progress lines.
 *   3. The background changes to the dark Limitless AI art and "Limitless AI" rises in (same style as step 1).
 *
 * Everything is one scrubbed GSAP timeline, so it plays both ways. Under reduced motion it shows end states.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hardReveal, readTx, resetReveal, type TxMode } from './transitions';

const T = 5.6; // timeline length in units (1 unit ≈ 96vh of scroll)
const STAT_AT = [0.6, 1.8, 3.0]; // when each stat starts arriving
const STAT_EXIT = 0.95; // …and when it starts leaving, relative to its arrival
const NS = 'http://www.w3.org/2000/svg';

export class Outro {
  private root!: HTMLElement;
  private tl!: gsap.core.Timeline;
  private tx: gsap.core.Timeline | null = null;
  private words: HTMLElement[] = [];
  private navAt = 0.4;
  private reduced = false;

  mount(): void {
    const root = document.querySelector<HTMLElement>('#dark-end');
    if (!root) return;
    this.root = root;
    const pin = root.querySelector<HTMLElement>('.limit__pin');
    const title = root.querySelector<HTMLElement>('.limit__title');
    const blocks = Array.from(root.querySelectorAll<HTMLElement>('.limit-block'));
    if (!pin || !title) return;

    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.words = this.splitWords(title);
    root.querySelectorAll<HTMLElement>('.stat__ring').forEach((r) => this.buildRing(r));

    if (this.reduced) {
      this.showEnd(root);
      return;
    }

    this.tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: pin,
        start: 'top top', // starts once the frame is pinned: it arrives as plain white, so its top edge never shows
        end: 'bottom bottom',
        scrub: 1.4,
        onUpdate: (self) => {
          root.dataset.navTheme = self.progress * T >= this.navAt ? 'dark' : 'light';
        },
      },
    });
    this.tl.set({}, {}, T);
    this.build(readTx('txo'));
    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      if (e.detail.key === 'txo') {
        this.build(e.detail.value as TxMode);
        ScrollTrigger.refresh();
      }
    }) as EventListener);

    // The three blocks ease up as they enter.
    if (blocks.length) {
      gsap.set(blocks, { autoAlpha: 0, y: 28 });
      gsap.to(blocks, {
        autoAlpha: 1,
        y: 0,
        duration: 1,
        ease: 'power2.out',
        stagger: 0.14,
        scrollTrigger: { trigger: root.querySelector('.limit__rest'), start: 'top 85%', once: true },
      });
    }
  }

  // -- Ring of tick marks (Figma "Ellipse": 412px, 1.6px ticks every ~34.5px, 29px long, fading white → 15%) -------------

  private buildRing(host: HTMLElement): void {
    const size = 520;
    const c = size / 2;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');

    // thin outer circle (draws in behind the ticks) and a fainter inner one — echoes the reference's overlapping circles
    const mk = (r: number, o: number, cls: string): SVGCircleElement => {
      const el = document.createElementNS(NS, 'circle');
      el.setAttribute('cx', String(c));
      el.setAttribute('cy', String(c));
      el.setAttribute('r', String(r));
      el.setAttribute('fill', 'none');
      el.setAttribute('stroke', '#fff');
      el.setAttribute('stroke-opacity', String(o));
      el.setAttribute('stroke-width', '1');
      el.setAttribute('class', cls);
      const len = 2 * Math.PI * r;
      el.setAttribute('stroke-dasharray', String(len));
      el.setAttribute('stroke-dashoffset', '0');
      return el;
    };
    svg.appendChild(mk(250, 0.16, 'ring-outer'));
    svg.appendChild(mk(150, 0.1, 'ring-inner'));

    const N = 38;
    const rIn = 191.3;
    const rOut = 220.7;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // the Figma stroke fades along a top-left → bottom-right gradient
      const proj = cos * 0.6 + sin * 0.79;
      const o = 1 - 0.85 * ((proj + 1) / 2);
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', (c + cos * rIn).toFixed(2));
      line.setAttribute('y1', (c + sin * rIn).toFixed(2));
      line.setAttribute('x2', (c + cos * rOut).toFixed(2));
      line.setAttribute('y2', (c + sin * rOut).toFixed(2));
      line.setAttribute('stroke', '#fff');
      line.setAttribute('stroke-width', '1.64');
      line.setAttribute('stroke-dasharray', '30 30');
      line.setAttribute('class', 'tick');
      line.dataset.o = o.toFixed(3);
      svg.appendChild(line);
    }
    host.appendChild(svg);
  }

  private showEnd(root: HTMLElement): void {
    gsap.set(root.querySelector('.limit__light'), { autoAlpha: 0 });
    gsap.set(root.querySelector('.limit__stats'), { autoAlpha: 0 });
    gsap.set(root.querySelector('.limit__art'), { autoAlpha: 1 });
    gsap.set([root.querySelector('.limit__title'), root.querySelector('.limit__sub')], { autoAlpha: 1 });
    root.querySelectorAll<HTMLElement>('.stat__n').forEach((n) => (n.textContent = n.dataset.to ?? ''));
    root.dataset.navTheme = 'dark';
  }

  /** (Re)builds the whole transition for a style. Safe to call again when the style changes. */
  private build(mode: TxMode): void {
    const root = this.root;
    const q = <E extends HTMLElement>(s: string): E => root.querySelector<E>(s)!;
    const light = q('.limit__light');
    const stats = q('.limit__stats');
    const statsBg = q('.stats__bg');
    const art = q('.limit__art');
    const orb = root.querySelector<HTMLElement>('.limit__orb');
    const title = q('.limit__title');
    const sub = q('.limit__sub');
    const scenes = Array.from(root.querySelectorAll<HTMLElement>('.stat'));
    const rail = q('.stats__rail');
    const fill = q('.stats__track i');
    const count = q('.stats__count');

    if (this.tx) {
      this.tl.remove(this.tx);
      this.tx.kill();
    }

    // neutral baseline
    [light, stats, art].forEach((el) => {
      resetReveal(el);
      gsap.set(el, { clearProps: 'opacity,visibility' });
    });
    gsap.set(stats, { opacity: 0 });
    gsap.set(art, { opacity: 0 });
    gsap.set(statsBg, { clearProps: 'transform' });
    gsap.set(light, { clearProps: 'transform' });
    if (orb) gsap.set(orb, { clearProps: 'transform' });
    gsap.set(this.words, { clearProps: 'all' });
    gsap.set([title, sub], { clearProps: 'transform' });
    scenes.forEach((sc) => {
      gsap.set(sc, { clearProps: 'transform,opacity,visibility' });
      gsap.set(sc.querySelectorAll('.stat__copy > *, .stat__num, .tick, .ring-outer, .ring-inner'), { clearProps: 'all' });
    });

    const tx = gsap.timeline({ defaults: { ease: 'none' } });
    this.tx = tx;
    this.tl.add(tx, 0);
    const soft = mode === 'soft';

    // ---- 1 · light page → stats background -------------------------------------------------------------------------
    if (soft) {
      tx.fromTo(light, { yPercent: 0 }, { yPercent: -7, duration: 1.0, ease: 'sine.inOut' }, 0);
      gsap.set(statsBg, { scale: 1.08, transformOrigin: '50% 100%' });
      tx.fromTo(stats, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'sine.inOut' }, 0.02);
      tx.to(statsBg, { scale: 1, duration: 1.2, ease: 'sine.out' }, 0);
      this.navAt = 0.4;
    } else {
      tx.fromTo(light, { yPercent: 0 }, { yPercent: -4, duration: 0.7, ease: 'power1.inOut' }, 0.05);
      hardReveal(tx, mode as Exclude<TxMode, 'soft'>, stats, 0.05, 0.6);
      this.navAt = 0.3;
    }

    // ---- 2 · the three stats travel sideways ------------------------------------------------------------------------
    let railIdx = { v: 0 };
    scenes.forEach((sc, k) => {
      const at = STAT_AT[k];
      const num = sc.querySelector<HTMLElement>('.stat__n')!;
      const target = Number(num.dataset.to ?? '0');
      const ticks = sc.querySelectorAll<SVGLineElement>('.tick');
      const outer = sc.querySelector<SVGCircleElement>('.ring-outer');
      const inner = sc.querySelector<SVGCircleElement>('.ring-inner');
      const copy = sc.querySelectorAll<HTMLElement>('.stat__copy > *');
      const numWrap = sc.querySelector<HTMLElement>('.stat__num')!;

      // pan: in from the right, out to the left (neighbours overlap while they pass)
      tx.fromTo(sc, { autoAlpha: 1, xPercent: 110 }, { xPercent: 0, duration: 0.55, ease: 'power2.inOut' }, at);
      if (k < scenes.length - 1) {
        tx.to(sc, { xPercent: -110, duration: 0.55, ease: 'power2.inOut' }, at + STAT_EXIT);
      } else {
        // the last stat leaves as the Limitless AI background arrives
        tx.to(sc, { xPercent: -110, duration: 0.55, ease: 'power2.inOut' }, at + STAT_EXIT + 0.1);
      }

      // the number counts up (ease-out), then settles
      num.textContent = '0';
      const o = { v: 0 };
      tx.to(o, { v: target, duration: 0.7, ease: 'power2.out', onUpdate: () => (num.textContent = String(Math.round(o.v))) }, at + 0.3);
      tx.fromTo(numWrap, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, at + 0.25);

      // the ring: ticks draw outward, clockwise from the top; the thin circles trace in behind
      tx.fromTo(
        ticks,
        { strokeDashoffset: 30, opacity: 0 },
        { strokeDashoffset: 0, opacity: (_i: number, el: Element) => Number((el as SVGLineElement).dataset.o), duration: 0.25, stagger: { each: 0.016 }, ease: 'power1.out' },
        at + 0.2
      );
      if (outer) tx.fromTo(outer, { strokeDashoffset: 1571 }, { strokeDashoffset: 0, duration: 1.0, ease: 'power2.inOut' }, at + 0.25);
      if (inner) tx.fromTo(inner, { strokeDashoffset: 942, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: 0.9, ease: 'power2.inOut' }, at + 0.45);

      // copy rises in once the number is up
      tx.fromTo(copy, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.1, ease: 'power2.out' }, at + 0.5);
    });

    // rail + counter: one line, 1/3 → 3/3 (continuous), counter follows the stat in focus
    gsap.set(fill, { scaleX: 1 / 3 });
    tx.fromTo(fill, { scaleX: 1 / 3 }, { scaleX: 1, duration: STAT_AT[2] - STAT_AT[0] + 0.5, ease: 'none' }, STAT_AT[0] + 0.3);
    railIdx = { v: 0 };
    tx.to(railIdx, {
      v: 2,
      duration: STAT_AT[2] - STAT_AT[0],
      ease: 'none',
      onUpdate: () => (count.textContent = `${String(Math.round(railIdx.v) + 1).padStart(2, '0')}/03`),
    }, STAT_AT[0] + 0.55);
    tx.fromTo(rail, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, STAT_AT[0] - 0.1);
    tx.to(rail, { autoAlpha: 0, duration: 0.3 }, STAT_AT[2] + STAT_EXIT);

    // ---- 3 · stats → Limitless AI -------------------------------------------------------------------------------
    const B = STAT_AT[2] + STAT_EXIT; // when the dark art starts arriving
    let wordsAt = B + 0.75;
    let subAt = B + 1.05;
    if (soft) {
      gsap.set(art, { autoAlpha: 0, y: () => (36 * window.innerWidth) / 1600, scale: 1.05, transformOrigin: '50% 100%' });
      tx.to(art, { autoAlpha: 1, duration: 0.8, ease: 'sine.inOut' }, B);
      tx.to(art, { y: 0, scale: 1, duration: 1.1, ease: 'sine.out' }, B - 0.03);
      tx.to(stats, { autoAlpha: 0, duration: 0.2 }, B + 0.85);
    } else {
      hardReveal(tx, mode as Exclude<TxMode, 'soft'>, art, B, 0.6);
      tx.to(stats, { autoAlpha: 0, duration: 0.05 }, B + 0.65);
      wordsAt = B + 0.5;
      subAt = B + 0.8;
    }
    if (orb) {
      gsap.set(orb, { scale: 0.94, transformOrigin: '50% 50%' });
      tx.to(orb, { scale: 1, duration: 1.0, ease: 'sine.out' }, B + 0.15);
    }
    gsap.set([title, sub], { autoAlpha: 1 });
    gsap.set(this.words, { autoAlpha: 0, y: 28 });
    gsap.set(sub, { autoAlpha: 0, y: 20 });
    tx.to(this.words, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.1, ease: 'power2.out' }, wordsAt);
    tx.to(sub, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, subAt);
  }

  /** Wraps each word in an inline-block span so it can rise on its own. */
  private splitWords(el: HTMLElement): HTMLElement[] {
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
}
