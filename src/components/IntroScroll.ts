/**
 * IntroScroll
 * ---------------------------------------------------------------------------
 * The scroll-driven intro on the AI page (Figma frame "AI FRAME", node 385:6860).
 * One pinned frame plays, in order:
 *   hero  →  statement 1  →  2  →  3  →  Welcome to NetApp
 * The background never scrolls with the page. During the first three statements
 * it is the dark video art; as statement 3 leaves, the dark art drifts up and
 * dims while a light layer (grain swoosh) rises behind it — so "dark → light"
 * is a parallax crossfade inside the frame, with no seam — and the Welcome
 * content replaces the text exactly like the earlier slides. After that the
 * frame releases and the page scrolls normally.
 *
 *   - one scrubbed GSAP timeline drives scene fades, word reveals, the light layer
 *   - counter ("01/03") + one long progress line cover the three statements
 *   - hero and nav leave together as one rigid unit (see syncExit)
 *
 * Reduced motion: no word reveals or slides; scenes cut.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hardReveal, readTx, resetReveal, type TxMode } from './transitions';
import { motion, splitIntoWords } from './Motion';

export type Dir = 'down' | 'side';

export function readDir(): Dir {
  return 'down'; // locked: the intro scrolls down the page (the sideways option was removed)
}

/** Opacity of a word before it is "read". */
const DIM = 0.22;
/** Scroll units for the opening screen before statement 1 (each statement = 1). */
const HERO = 0.5;
/** Scroll units for the Welcome slide (enter + hold) after the last statement. */
const WELCOME = 2.2;

export class IntroScroll {
  private root!: HTMLElement;
  private scenes: HTMLElement[] = [];
  private welcome!: HTMLElement;
  private countEl!: HTMLElement;
  private fillEl!: HTMLElement;
  private heroEl!: HTMLElement;
  private railEls: HTMLElement[] = [];
  private activeState = -9; // -1 hero, 0..n-1 statements, n welcome
  private total = 0;
  private navEl: HTMLElement | null = null;
  private mainTl!: gsap.core.Timeline;
  private wTl: gsap.core.Timeline | null = null;
  private sTl: gsap.core.Timeline | null = null;
  private dir: Dir = 'down';
  private W0 = 0;
  private reducedMotion = false;
  private navT = 0.65 + 2.9; // when the nav flips to its light theme (in statement units)
  private actT = 0.95 + 2.9; // when the Welcome slide becomes interactive

  mount(): void {
    const intro = document.querySelector<HTMLElement>('#intro');
    if (!intro) return;
    this.root = intro;
    this.heroEl = intro.querySelector<HTMLElement>('.intro-scene--hero')!;
    this.welcome = intro.querySelector<HTMLElement>('.intro-scene--welcome')!;
    this.railEls = Array.from(intro.querySelectorAll<HTMLElement>('.intro__rail, .intro__meta'));
    this.scenes = Array.from(
      intro.querySelectorAll<HTMLElement>(
        '.intro-scene:not(.intro-scene--hero):not(.intro-scene--welcome)'
      )
    );
    this.countEl = intro.querySelector<HTMLElement>('[data-intro-count]')!;
    this.fillEl = intro.querySelector<HTMLElement>('.intro__rail-fill')!;
    if (!this.scenes.length || !this.countEl || !this.fillEl) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scenes.forEach((s) => this.splitWords(s));
    if (this.welcome) this.splitWords(this.welcome);

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: intro,
        start: 'top top',
        end: 'bottom bottom',
        scrub: reduced ? true : 1.4, // longer catch-up = softer, less jolty
        onUpdate: (self) => this.sync(self.progress),
      },
    });

    const n = this.scenes.length;
    this.total = HERO + n + WELCOME;

    // (The opening screen exits on its own, in lockstep with the nav — see syncExit.)
    // The progress line + counter arrive with statement 1.
    tl.fromTo(this.railEls, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, HERO - 0.05);

    // Statement slides are built by buildScenes() so the scroll direction can be switched live
    // (content travels DOWN the page, or SIDEWAYS like moving right along it).
    this.mainTl = tl;
    this.reducedMotion = reduced;
    this.buildScenes(readDir());
    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      if (e.detail.key === 'dir') {
        this.buildScenes(e.detail.value as Dir);
        this.buildWelcome(readTx('tx'));
        this.syncExit();
        ScrollTrigger.refresh();
      }
    }) as EventListener);

    // ---- Welcome slide: background goes dark → light, content replaces the text ----
    // Built by buildWelcome() so the style can be switched live (soft crossfade or one of the hard reveals).
    this.W0 = HERO + n - 0.1;
    this.buildWelcome(readTx('tx'));
    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      if (e.detail.key === 'tx') {
        this.buildWelcome(e.detail.value as TxMode);
        ScrollTrigger.refresh();
      }
    }) as EventListener);

    // Pad the tail so progress maps cleanly onto the timeline.
    tl.set({}, {}, this.total);

    // Workload accordion: one panel open at a time.
    const accItems = Array.from(intro.querySelectorAll<HTMLElement>('.intro-acc__item'));
    accItems.forEach((item) => {
      const head = item.querySelector<HTMLButtonElement>('.intro-acc__head');
      head?.addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        accItems.forEach((o) => {
          o.classList.remove('is-open');
          o.querySelector('.intro-acc__head')?.setAttribute('aria-expanded', 'false');
        });
        if (open) {
          item.classList.add('is-open');
          head.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // The background video is decoration; honour reduced motion.
    if (reduced) intro.querySelector<HTMLVideoElement>('.intro__video')?.pause();

    // The Welcome slide is laid out in Figma pixels and scaled to fit as one unit.
    const setFit = (): void => {
      document.documentElement.style.setProperty('--fit', String(Math.min(window.innerWidth / 1600, window.innerHeight / 930)));
    };
    setFit();
    window.addEventListener('resize', setFit);

    // Opening screen + nav leave together on the first scroll.
    this.navEl = document.querySelector<HTMLElement>('.nav-bar-wrapper');
    window.addEventListener('scroll', () => this.syncExit(), { passive: true });
    window.addEventListener('resize', () => this.syncExit());
    this.syncExit();

    this.sync(0);
    if (!reduced && window.scrollY < 80) this.playHeroIn(intro);
  }

  /** (Re)builds the three statement slides. `down`: fade + rise like before. `side`: each slide travels in from the
   *  right and leaves to the left, as if you were moving right along one long page (background stays pinned). */
  private buildScenes(dir: Dir): void {
    const tl = this.mainTl;
    const n = this.scenes.length;
    const reduced = this.reducedMotion;
    this.dir = dir;

    if (this.sTl) {
      tl.remove(this.sTl);
      this.sTl.kill();
    }
    const all = this.scenes.flatMap((s) => [
      s,
      ...Array.from(s.querySelectorAll<HTMLElement>('.intro-word, [data-intro-side], [data-intro-item]')),
    ]);
    gsap.set(all, { clearProps: 'opacity,visibility,transform,filter' });

    const s = gsap.timeline({ defaults: { ease: 'none' } });
    this.sTl = s;
    tl.add(s, 0);
    const side = dir === 'side' && !reduced;

    this.scenes.forEach((scene, i) => {
      const words = Array.from(scene.querySelectorAll<HTMLElement>('.intro-word'));
      const last = i === n - 1;
      const at = HERO + i; // this statement's start on the timeline

      if (side) {
        // Travel: in from the right, out to the left. Neighbouring slides overlap while they pass.
        s.fromTo(scene, { autoAlpha: 1, xPercent: 110 }, { xPercent: 0, duration: 0.5, ease: 'power2.inOut' }, (i === 0 ? HERO : at) - 0.1);
        s.to(scene, { xPercent: -110, duration: 0.5, ease: 'power2.inOut' }, at + 0.72);
      } else {
        s.fromTo(
          scene,
          { autoAlpha: 0, y: reduced ? 0 : 20 },
          { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power1.out' },
          i === 0 ? HERO : at
        );
        s.to(
          scene,
          { autoAlpha: 0, y: reduced ? 0 : -20, duration: last ? 0.3 : 0.2, ease: 'power1.in' },
          last ? at + 0.75 : at + 0.8
        );
      }

      // Word-by-word reveal.
      if (words.length) {
        if (reduced) gsap.set(words, { opacity: 1 });
        else s.fromTo(words, { opacity: DIM }, { opacity: 1, duration: 0.2, stagger: { each: 0.5 / words.length, ease: 'none' } }, at + 0.2);
      }

      // Side content rises in with its statement.
      const sideEls = scene.querySelectorAll<HTMLElement>('[data-intro-side]');
      if (sideEls.length) {
        s.fromTo(
          sideEls,
          { autoAlpha: 0, y: reduced ? 0 : 20 },
          { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.1, ease: 'power1.out' },
          at + 0.3
        );
      }
      // Staggered items (checklist, workload rows) land after the copy.
      const items = scene.querySelectorAll<HTMLElement>('[data-intro-item]');
      if (items.length) {
        s.fromTo(
          items,
          { autoAlpha: 0, y: reduced ? 0 : 16 },
          { autoAlpha: 1, y: 0, duration: 0.18, stagger: 0.14, ease: 'power1.out' },
          at + (last ? 0.3 : 0.62)
        );
      }
    });
  }

  /** (Re)builds the dark → light slide for a style. Safe to call again when the style changes. */
  private buildWelcome(_requested: TxMode): void {
    const mode: TxMode = 'soft'; // locked: the dark art fades out onto the page's one textured background
    const intro = this.root;
    const tl = this.mainTl;
    const n = this.scenes.length;
    const reduced = this.reducedMotion;
    const welcome = this.welcome;
    const light = intro.querySelector<HTMLElement>('.intro__light');
    const lightInner = intro.querySelector<HTMLElement>('.intro__light-inner');
    const darkBg = intro.querySelector<HTMLElement>('.intro__bg');
    if (!welcome) return;

    if (this.wTl) {
      tl.remove(this.wTl);
      this.wTl.kill();
    }
    const side = Array.from(welcome.querySelectorAll<HTMLElement>('[data-intro-side]'));
    const items = Array.from(welcome.querySelectorAll<HTMLElement>('[data-intro-item]'));
    const words = Array.from(welcome.querySelectorAll<HTMLElement>('.intro-word'));

    // neutral baseline, then apply the style
    gsap.set([welcome, ...words, ...side, ...items], { clearProps: 'opacity,visibility,transform,filter' });
    if (light) {
      resetReveal(light);
      gsap.set(light, { clearProps: 'opacity,visibility' });
    }
    if (lightInner) gsap.set(lightInner, { clearProps: 'transform' });
    if (darkBg) gsap.set(darkBg, { clearProps: 'transform,opacity' });
    gsap.set(intro, { clearProps: 'backgroundColor' });
    if (darkBg) gsap.set(darkBg, { scale: 1.1, transformOrigin: '50% 0%' });

    const w = gsap.timeline({ defaults: { ease: 'none' } });
    this.wTl = w;
    tl.add(w, this.W0);

    const soft = mode === 'soft';
    // [welcome content, words, side cards, items] — soft waits for the light; hard styles land fast
    const at = soft ? { c: 0.95, w: 1.0, s: 1.22, i: 1.5 } : { c: 0.55, w: 0.6, s: 0.8, i: 1.05 };
    this.navT = n - 0.1 + (soft ? 0.65 : 0.45);
    this.actT = n - 0.1 + (soft ? 0.95 : 0.55);

    if (light && lightInner && darkBg) {
      if (soft) {
        w.to(darkBg, { yPercent: reduced ? 0 : -7, duration: 1.6, ease: 'sine.inOut' }, 0);
        w.fromTo(light, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'sine.inOut' }, 0); // drives the texture layer (Flow.ts)
        w.fromTo(darkBg, { opacity: 1 }, { opacity: 0, duration: 1.2, ease: 'sine.inOut' }, 0);
        w.fromTo(intro, { backgroundColor: '#110f1a' }, { backgroundColor: '#ffffff', duration: 1.2, ease: 'sine.inOut' }, 0);
        w.fromTo(lightInner, { yPercent: reduced ? 0 : 9 }, { yPercent: 0, duration: 1.6, ease: 'sine.out' }, 0);
      } else {
        w.to(darkBg, { yPercent: reduced ? 0 : -5, duration: 0.9, ease: 'power1.inOut' }, 0.05);
        hardReveal(w, mode as Exclude<TxMode, 'soft' | 'pan'>, light, 0.05, 0.75);
      }
    }
    w.fromTo(this.railEls, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.4, immediateRender: false }, soft ? 0.15 : 0.05);

    if (this.dir === 'side' && !reduced) {
      w.fromTo(welcome, { autoAlpha: 1, xPercent: 110 }, { xPercent: 0, duration: 0.55, ease: 'power2.inOut' }, 0.05);
    } else {
      w.fromTo(welcome, { autoAlpha: 0, y: reduced ? 0 : 20 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power1.out' }, at.c);
    }
    if (words.length) {
      if (reduced) gsap.set(words, { opacity: 1 });
      else w.fromTo(words, { opacity: DIM }, { opacity: 1, duration: 0.2, stagger: { each: 0.35 / words.length, ease: 'none' } }, at.w);
    }
    if (side.length) {
      w.fromTo(side, { autoAlpha: 0, y: reduced ? 0 : 24 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.14, ease: 'power1.out' }, at.s);
    }
    if (items.length) {
      w.fromTo(items, { autoAlpha: 0, y: reduced ? 0 : 16 }, { autoAlpha: 1, y: 0, duration: 0.2, stagger: 0.12, ease: 'power1.out' }, at.i);
    }
  }

  /** On load: the background rises out of the dark, the headline lifts in word by word,
   *  then the logos, nav and (via CSS) the Genie box ease in behind it. */
  private playHeroIn(intro: HTMLElement): void {
    const title = intro.querySelector<HTMLElement>('.intro-hero__title');
    const logos = intro.querySelector<HTMLElement>('.intro-hero__logos');
    const art = intro.querySelector<HTMLElement>('.intro__art');
    const navInner = document.querySelector<HTMLElement>('.nav-bar-inner');
    if (!title) return;

    const m = motion();
    const words = splitIntoWords(title);

    const tl = gsap.timeline({ delay: 0.15, defaults: { ease: 'power3.out' } });
    if (art) tl.from(art, { opacity: 0, duration: 1.8, ease: 'power1.out' }, 0);
    tl.from(words, { autoAlpha: 0, y: m.words.y, filter: m.words.blur ? `blur(${m.words.blur}px)` : 'none', duration: m.words.dur, stagger: m.words.stagger, ease: m.ease }, 0.35);
    if (logos) tl.from(logos, { autoAlpha: 0, duration: 1.2, ease: 'power1.out' }, 1.15);
    if (navInner) tl.from(navInner, { autoAlpha: 0, y: -18, duration: 1.1 }, 0.7);
  }

  /** Wraps each word of every `[data-split]` element in a span; returns them. */
  private splitWords(scope: HTMLElement): HTMLElement[] {
    const out: HTMLElement[] = [];
    scope.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
      const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ');
      el.setAttribute('aria-label', text);
      el.textContent = '';
      text.split(' ').forEach((word, idx, arr) => {
        const span = document.createElement('span');
        span.className = 'intro-word';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = word;
        el.appendChild(span);
        out.push(span);
        if (idx < arr.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
    return out;
  }

  /** Counter, one long progress line, interactive scene, and the nav theme. */
  private sync(progress: number): void {
    const n = this.scenes.length;
    const t = progress * this.total - HERO; // < 0 while the opening screen is up
    const inWelcome = t >= this.actT;
    const state = t < 0 ? -1 : inWelcome ? n : Math.min(n - 1, Math.floor(t));

    // One line across all statements: each fills a third of the width.
    this.fillEl.style.transform = `scaleX(${Math.min(1, Math.max(0, t / n))})`;

    if (state !== this.activeState) {
      this.activeState = state;
      if (state >= 0 && state < n) this.countEl.textContent = String(state + 1).padStart(2, '0');
      this.heroEl.classList.toggle('is-active', state < 0);
      this.scenes.forEach((s, i) => s.classList.toggle('is-active', i === state));
      this.welcome?.classList.toggle('is-active', state === n);
      // The nav turns dark-on-light once the light layer is up.
      this.railEls.forEach((el) => el.classList.toggle('is-s1', state === 0));
      this.root.dataset.navTheme = t >= this.navT ? 'light' : 'dark';
    }
  }

  /**
   * First scroll: the opening headline + logos and the nav bar leave as ONE
   * rigid unit — both are carried up at the same speed (faster than the page),
   * so the nav never slides over the headline and neither "catches up" to the
   * other. The nav is normally in flow (moves 1:1 with scroll); this adds the
   * extra offset. Only while the nav is in flow — the scroll-up reveal (fixed)
   * is untouched.
   */
  private syncExit(): void {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const dist = vh * 0.4; // scroll distance over which the unit exits
    const k = (vh * 0.72) / dist; // how much faster than the page it travels
    const m = Math.min(y, dist);

    if (this.dir === 'side') {
      const p = Math.min(1, y / dist);
      this.heroEl.style.transform = `translate3d(${-p * 1.1 * window.innerWidth}px, 0, 0)`;
      this.heroEl.style.visibility = y >= dist ? 'hidden' : '';
      if (this.navEl) this.navEl.style.transform = '';
      return;
    }
    this.heroEl.style.transform = `translateY(${-k * m}px)`;
    this.heroEl.style.visibility = y >= dist ? 'hidden' : '';

    const nav = this.navEl;
    if (!nav) return;
    if (nav.classList.contains('is-fixed')) {
      nav.style.transform = '';
      return;
    }
    // In flow the nav already moves −y; add the offset that makes it −k·m.
    nav.style.transform = `translateY(${m * (1 - k)}px)`;
  }
}
