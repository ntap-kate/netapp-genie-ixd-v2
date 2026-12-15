/**
 * Outro — the stats, then Limitless AI
 * ---------------------------------------------------------------------------
 * One pinned frame at the end of the light page, three movements:
 *
 *   1. The light page hands over to the pink/crimson stats background. Style (panel: "Manage → stats → Limitless AI"):
 *      soft fade · hard wipe · cut · slide right (the light page slides out left, the stats arrive from the right).
 *   2. Three stats (1+ EB · 4TB/S · 99%; Figma 401:15755). Each arrives, its number counts up and the ring of tick
 *      marks around it draws in, clockwise. The slides can go DOWN the page (default — fade + rise, like the top of the
 *      page) or SIDEWAYS (pan right-to-left). The rail along the top fills 0 → 100% across the three.
 *   3. The background hands over to the dark Limitless AI art (same style as step 1) and "Limitless AI" rises in.
 *      The orb is its own layer: panel option "Orb on scroll" picks how it moves independently of the art.
 *
 * One scrubbed GSAP timeline, so it plays both ways. Under reduced motion it shows end states.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hardReveal, readTx, resetReveal, type TxMode } from './transitions';
import { motion } from './Motion';

const T = 5.2; // timeline length in units (1 unit ≈ 88vh of scroll)
const STAT_AT = [0.6, 1.75, 2.9]; // when each stat starts arriving
const STAT_EXIT = 0.85; // …and when it starts leaving, relative to its arrival
const NS = 'http://www.w3.org/2000/svg';

export type StatsDir = 'down' | 'side';
export type OrbMode = 'still' | 'rise' | 'orbit' | 'zoom' | 'pointer';

export function readSDir(): StatsDir {
  const v = new URLSearchParams(window.location.search).get('sdir') ?? localStorage.getItem('opt-sdir') ?? 'down';
  return v === 'side' ? 'side' : 'down';
}

export function readOrb(): OrbMode {
  const v = new URLSearchParams(window.location.search).get('orb') ?? localStorage.getItem('opt-orb') ?? 'still';
  return (['still', 'rise', 'orbit', 'zoom', 'pointer'] as string[]).includes(v) ? (v as OrbMode) : 'still';
}

export class Outro {
  private root!: HTMLElement;
  private tl!: gsap.core.Timeline;
  private tx: gsap.core.Timeline | null = null;
  private words: HTMLElement[] = [];
  private navAt = 0.35;
  private reduced = false;
  private mode: TxMode = 'soft';
  private sdir: StatsDir = 'down';
  private orbMode: OrbMode = 'still';
  private orbX: ((v: number) => void) | null = null;
  private orbY: ((v: number) => void) | null = null;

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

    this.mode = readTx('txo');
    this.sdir = readSDir();
    this.orbMode = readOrb();

    this.tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: pin,
        start: 'top top', // starts once the frame is pinned: it arrives as plain white, so its top edge never shows
        end: 'bottom bottom',
        scrub: 1.6, // a longer catch-up makes every beat glide
        onUpdate: (self) => {
          root.dataset.navTheme = self.progress * T >= this.navAt ? 'dark' : 'light';
        },
      },
    });
    this.tl.set({}, {}, T);
    this.build();
    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      const { key, value } = e.detail;
      if (key === 'txo') this.mode = value as TxMode;
      else if (key === 'sdir') this.sdir = value as StatsDir;
      else if (key === 'orb') this.orbMode = value as OrbMode;
      else return;
      this.build();
      ScrollTrigger.refresh();
    }) as EventListener);

    // Orb "pointer" option: it also leans toward/away from the cursor, on top of its scroll motion.
    window.addEventListener(
      'pointermove',
      (e) => {
        if (this.orbMode !== 'pointer' || !this.orbX || !this.orbY) return;
        this.orbX(-(e.clientX / window.innerWidth - 0.5) * 70);
        this.orbY(-(e.clientY / window.innerHeight - 0.5) * 46);
      },
      { passive: true }
    );

    // The three blocks ease up as they enter.
    if (blocks.length) {
      const m = motion();
      gsap.set(blocks, { autoAlpha: 0, y: m.y + 4 });
      gsap.to(blocks, {
        autoAlpha: 1,
        y: 0,
        duration: m.dur,
        ease: m.ease,
        stagger: m.stagger,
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

    // a very faint inner circle sits behind the ticks (the thin outer circle is gone)
    const inner = document.createElementNS(NS, 'circle');
    inner.setAttribute('cx', String(c));
    inner.setAttribute('cy', String(c));
    inner.setAttribute('r', '150');
    inner.setAttribute('fill', 'none');
    inner.setAttribute('stroke', '#fff');
    inner.setAttribute('stroke-opacity', '0.1');
    inner.setAttribute('stroke-width', '1');
    inner.setAttribute('class', 'ring-inner');
    inner.setAttribute('stroke-dasharray', String(2 * Math.PI * 150));
    inner.setAttribute('stroke-dashoffset', '0');
    svg.appendChild(inner);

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

  /** (Re)builds the whole transition for the current choices. Safe to call again when an option changes. */
  private build(): void {
    const mode = this.mode;
    const root = this.root;
    const q = <E extends HTMLElement>(s: string): E => root.querySelector<E>(s)!;
    const light = q('.limit__light');
    const stats = q('.limit__stats');
    const art = q('.limit__art');
    const orbWrap = root.querySelector<HTMLElement>('.limit__orbwrap');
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
    gsap.set(light, { clearProps: 'transform' });
    if (orbWrap) gsap.set(orbWrap, { clearProps: 'all' });
    gsap.set(this.words, { clearProps: 'all' });
    gsap.set([title, sub], { clearProps: 'transform' });
    scenes.forEach((sc) => {
      gsap.set(sc, { clearProps: 'transform,opacity,visibility' });
      gsap.set(sc.querySelectorAll('.stat__copy > *, .stat__num, .tick, .ring-inner'), { clearProps: 'all' });
    });

    const tx = gsap.timeline({ defaults: { ease: 'none' } });
    this.tx = tx;
    this.tl.add(tx, 0);
    const pan = mode === 'pan';
    const soft = mode === 'soft';
    const hard = !soft && !pan ? (mode as Exclude<TxMode, 'soft' | 'pan'>) : null;

    // ---- 1 · light page → stats ------------------------------------------------------------------------------------
    if (pan) {
      // moving right along the page: the white page slides out to the left, the stats arrive from the right
      tx.fromTo(light, { xPercent: 0 }, { xPercent: -100, duration: 0.95, ease: 'power2.inOut' }, 0.03);
      tx.fromTo(stats, { autoAlpha: 1, xPercent: 100 }, { xPercent: 0, duration: 0.95, ease: 'power2.inOut' }, 0.03);
      this.navAt = 0.45;
    } else if (soft) {
      tx.fromTo(light, { yPercent: 0 }, { yPercent: -6, duration: 1.0, ease: 'sine.inOut' }, 0);
      tx.fromTo(stats, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'sine.inOut' }, 0.02);
      this.navAt = 0.38;
    } else {
      tx.fromTo(light, { yPercent: 0 }, { yPercent: -4, duration: 0.8, ease: 'power1.inOut' }, 0.05);
      hardReveal(tx, hard!, stats, 0.05, 0.65);
      this.navAt = 0.33;
    }

    // ---- 2 · the three stats ----------------------------------------------------------------------------------------
    const side = this.sdir === 'side';
    scenes.forEach((sc, k) => {
      const at = STAT_AT[k];
      const last = k === scenes.length - 1;
      const num = sc.querySelector<HTMLElement>('.stat__n')!;
      const target = Number(num.dataset.to ?? '0');
      const ticks = sc.querySelectorAll<SVGLineElement>('.tick');
      const inner = sc.querySelector<SVGCircleElement>('.ring-inner');
      const copy = sc.querySelectorAll<HTMLElement>('.stat__copy > *');
      const numWrap = sc.querySelector<HTMLElement>('.stat__num')!;

      if (side) {
        // sideways: in from the right, out to the left — slower and softer than before
        tx.fromTo(sc, { autoAlpha: 1, xPercent: 110 }, { xPercent: 0, duration: 0.8, ease: 'sine.inOut' }, at);
        tx.to(sc, { xPercent: -110, duration: 0.8, ease: 'sine.inOut' }, at + STAT_EXIT + (last ? 0.05 : 0));
      } else {
        // down the page, like the top of the page: each stat rises into place and lifts away
        tx.fromTo(sc, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.75, ease: 'sine.out' }, at);
        tx.to(sc, { autoAlpha: 0, y: -36, duration: 0.6, ease: 'sine.in' }, at + STAT_EXIT);
      }

      // the number counts up (ease-out), then settles
      num.textContent = '0';
      const o = { v: 0 };
      tx.to(o, { v: target, duration: 0.7, ease: 'power2.out', onUpdate: () => (num.textContent = String(Math.round(o.v))) }, at + 0.3);
      tx.fromTo(numWrap, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' }, at + 0.25);

      // the ring: ticks draw outward, clockwise from the top
      tx.fromTo(
        ticks,
        { strokeDashoffset: 30, opacity: 0 },
        { strokeDashoffset: 0, opacity: (_i: number, el: Element) => Number((el as SVGLineElement).dataset.o), duration: 0.25, stagger: { each: 0.014 }, ease: 'power1.out' },
        at + 0.2
      );
      if (inner) tx.fromTo(inner, { strokeDashoffset: 942, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: 0.8, ease: 'power2.inOut' }, at + 0.4);

      // copy rises in once the number is up
      tx.fromTo(copy, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.09, ease: 'power2.out' }, at + 0.45);
    });

    // rail + counter: one line, 0 → 100% across the three stats; the counter follows the stat in focus
    const railStart = STAT_AT[0] + 0.25;
    const railEnd = STAT_AT[2] + STAT_EXIT;
    gsap.set(fill, { scaleX: 0 });
    tx.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: railEnd - railStart, ease: 'none' }, railStart);
    const railIdx = { v: 0 };
    tx.to(railIdx, {
      v: 2,
      duration: STAT_AT[2] - STAT_AT[0],
      ease: 'none',
      onUpdate: () => (count.textContent = `${String(Math.round(railIdx.v) + 1).padStart(2, '0')}/03`),
    }, STAT_AT[0] + 0.5);
    tx.fromTo(rail, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, STAT_AT[0] - 0.1);
    tx.to(rail, { autoAlpha: 0, duration: 0.3 }, railEnd);

    // ---- 3 · stats → Limitless AI -------------------------------------------------------------------------------
    const B = STAT_AT[2] + STAT_EXIT; // when the dark art starts arriving
    let wordsAt = B + 0.6;
    let subAt = B + 0.85;
    if (pan) {
      tx.fromTo(art, { autoAlpha: 1, xPercent: 100 }, { xPercent: 0, duration: 0.95, ease: 'power2.inOut' }, B);
      tx.to(stats, { xPercent: -100, duration: 0.95, ease: 'power2.inOut' }, B);
    } else if (soft) {
      tx.to(art, { autoAlpha: 1, duration: 0.8, ease: 'sine.inOut' }, B);
      tx.to(stats, { autoAlpha: 0, duration: 0.2 }, B + 0.8);
    } else {
      hardReveal(tx, hard!, art, B, 0.6);
      tx.to(stats, { autoAlpha: 0, duration: 0.05 }, B + 0.6);
      wordsAt = B + 0.5;
      subAt = B + 0.75;
    }

    // The orb is its own layer, so it can move differently from the art behind it.
    this.buildOrb(tx, orbWrap, B);

    gsap.set([title, sub], { autoAlpha: 1 });
    gsap.set(this.words, { autoAlpha: 0, y: 26 });
    gsap.set(sub, { autoAlpha: 0, y: 18 });
    tx.to(this.words, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.09, ease: 'power2.out' }, wordsAt);
    tx.to(sub, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, subAt);
  }

  /** Orb motion options — all tied to the scroll through the Limitless AI beat. */
  private buildOrb(tx: gsap.core.Timeline, orb: HTMLElement | null, B: number): void {
    this.orbX = this.orbY = null;
    if (!orb) return;
    const span = T - B;
    const vw = window.innerWidth;
    switch (this.orbMode) {
      case 'still':
        // arrives with a slight settle; the gentle float is CSS
        gsap.set(orb, { scale: 0.94, transformOrigin: '50% 50%' });
        tx.to(orb, { scale: 1, duration: 0.9, ease: 'sine.out' }, B + 0.1);
        break;
      case 'rise':
        // lifts slowly up through the frame while it grows a little — clearly separate from the art
        gsap.set(orb, { yPercent: 22, scale: 0.94, transformOrigin: '50% 50%' });
        tx.to(orb, { yPercent: -14, scale: 1.06, duration: span, ease: 'none' }, B);
        break;
      case 'orbit':
        // travels a gentle arc across the frame, turning as it goes
        gsap.set(orb, { x: -0.06 * vw, yPercent: 12, rotate: -10, transformOrigin: '50% 50%' });
        tx.to(orb, { x: 0.06 * vw, yPercent: -12, rotate: 12, duration: span, ease: 'sine.inOut' }, B);
        break;
      case 'zoom':
        // pulls toward you out of a soft blur
        gsap.set(orb, { scale: 0.72, filter: 'blur(14px)', transformOrigin: '50% 50%' });
        tx.to(orb, { scale: 1.22, filter: 'blur(0px)', duration: span * 0.9, ease: 'power1.out' }, B);
        break;
      case 'pointer':
        // rises like "rise", and also leans against the cursor for depth
        gsap.set(orb, { yPercent: 18, scale: 0.95, transformOrigin: '50% 50%' });
        tx.to(orb, { yPercent: -10, scale: 1.05, duration: span, ease: 'none' }, B);
        this.orbX = gsap.quickTo(orb, 'x', { duration: 1.2, ease: 'power3.out' });
        this.orbY = gsap.quickTo(orb, 'y', { duration: 1.2, ease: 'power3.out' });
        break;
    }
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
