/**
 * IntroScroll
 * ---------------------------------------------------------------------------
 * The scroll-driven intro above the hero (Figma frame "AI FRAME", node 385:6860).
 * Pattern borrowed from integratedbio.com: the background never moves, and
 * three statements play one after another while the page scrolls.
 *
 *   - `.intro` is a tall section; `.intro__sticky` pins to the viewport.
 *   - One scrubbed GSAP timeline (3 units = 3 scenes) drives the scene
 *     crossfades and the word-by-word gray → white reveal of each statement.
 *   - Counter ("01/03") and the cyan progress line follow scroll progress;
 *     the line fills 0 → 100% across each scene and restarts for the next.
 *
 * Reduced motion: statements are fully white (no word reveal) and scenes cut
 * instead of sliding.
 */
import gsap from 'gsap';

/** Opacity of a word before it is "read". */
const DIM = 0.22;
/** Scroll units for the opening screen before statement 1 (each statement = 1). */
const HERO = 0.5;
/** Extra scroll after the last statement: it leaves while the light page fades up. */
const TAIL = 0.5;

export class IntroScroll {
  private scenes: HTMLElement[] = [];
  private countEl!: HTMLElement;
  private fillEl!: HTMLElement;
  private heroEl!: HTMLElement;
  private railEls: HTMLElement[] = [];
  private activeIdx = -2;
  private total = 0;
  private navEl: HTMLElement | null = null;

  mount(): void {
    const intro = document.querySelector<HTMLElement>('#intro');
    if (!intro) return;
    this.heroEl = intro.querySelector<HTMLElement>('.intro-scene--hero')!;
    this.railEls = Array.from(intro.querySelectorAll<HTMLElement>('.intro__rail, .intro__meta'));
    this.scenes = Array.from(
      intro.querySelectorAll<HTMLElement>('.intro-scene:not(.intro-scene--hero)')
    );
    this.countEl = intro.querySelector<HTMLElement>('[data-intro-count]')!;
    this.fillEl = intro.querySelector<HTMLElement>('.intro__rail-fill')!;
    if (!this.scenes.length || !this.countEl || !this.fillEl) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wordsByScene = this.scenes.map((s) => this.splitWords(s));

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
    this.total = HERO + n + TAIL;

    // (The opening screen exits on its own, in lockstep with the nav — see syncExit.)
    // The progress line + counter arrive with statement 1.
    tl.fromTo(this.railEls, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, HERO - 0.05);

    this.scenes.forEach((scene, i) => {
      const words = wordsByScene[i];
      const last = i === n - 1;
      const at = HERO + i; // this statement's start on the timeline

      // Enter.
      tl.fromTo(
        scene,
        { autoAlpha: 0, y: reduced ? 0 : 20 },
        { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power1.out' },
        i === 0 ? HERO : at
      );
      // Exit (the last scene holds until the intro scrolls away).
      tl.to(
        scene,
        { autoAlpha: 0, y: reduced ? 0 : -20, duration: last ? 0.3 : 0.2, ease: 'power1.in' },
        last ? at + 0.75 : at + 0.8
      );

      // Word-by-word reveal.
      if (words.length) {
        if (reduced) {
          gsap.set(words, { opacity: 1 });
        } else {
          tl.fromTo(
            words,
            { opacity: DIM },
            {
              opacity: 1,
              duration: 0.2,
              stagger: { each: 0.5 / words.length, ease: 'none' },
            },
            at + 0.2
          );
        }
      }

      // Side content rises in with its statement.
      const side = scene.querySelectorAll<HTMLElement>('[data-intro-side]');
      if (side.length) {
        tl.fromTo(
          side,
          { autoAlpha: 0, y: reduced ? 0 : 20 },
          { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.1, ease: 'power1.out' },
          at + 0.3
        );
      }
      // Staggered items (checklist, workload rows) land after the copy.
      const items = scene.querySelectorAll<HTMLElement>('[data-intro-item]');
      if (items.length) {
        tl.fromTo(
          items,
          { autoAlpha: 0, y: reduced ? 0 : 16 },
          { autoAlpha: 1, y: 0, duration: 0.18, stagger: 0.14, ease: 'power1.out' },
          at + (last ? 0.3 : 0.62)
        );
      }
    });

    // Pad the tail so progress maps cleanly onto the timeline.
    tl.set({}, {}, this.total);

    // Workload accordion: one panel open at a time.
    const items = Array.from(intro.querySelectorAll<HTMLElement>('.intro-acc__item'));
    items.forEach((item) => {
      const head = item.querySelector<HTMLButtonElement>('.intro-acc__head');
      head?.addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        items.forEach((o) => {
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

    // Opening screen + nav leave together on the first scroll.
    this.navEl = document.querySelector<HTMLElement>('.nav-bar-wrapper');
    window.addEventListener('scroll', () => this.syncExit(), { passive: true });
    window.addEventListener('resize', () => this.syncExit());
    this.syncExit();

    this.sync(0);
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

  /** Counter, one long progress line, and which scene is interactive. */
  private sync(progress: number): void {
    const n = this.scenes.length;
    const t = progress * this.total - HERO; // < 0 while the opening screen is up
    const idx = t < 0 ? -1 : Math.min(n - 1, Math.floor(t));

    // One line across all statements: each fills a third of the width.
    this.fillEl.style.transform = `scaleX(${Math.min(1, Math.max(0, t / n))})`;

    if (idx !== this.activeIdx) {
      this.activeIdx = idx;
      if (idx >= 0) this.countEl.textContent = String(idx + 1).padStart(2, '0');
      this.heroEl.classList.toggle('is-active', idx < 0);
      this.scenes.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    }
  }

  /**
   * First scroll: the opening headline + logos and the nav bar leave the frame
   * on the same scroll distance, so neither goes first. The hero rides up
   * faster than the page; the nav (normally in flow, 1:1 with scroll) is eased
   * to finish at exactly the same moment. Only while the nav is in flow — the
   * scroll-up reveal (fixed) is untouched.
   */
  private syncExit(): void {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const dist = vh * 0.4; // scroll distance for the exit (longer = calmer)
    const p = Math.min(1, y / dist);

    this.heroEl.style.transform = `translateY(${-p * vh * 0.85}px)`;
    this.heroEl.style.visibility = p >= 1 ? 'hidden' : '';

    const nav = this.navEl;
    if (!nav) return;
    if (nav.classList.contains('is-fixed')) {
      nav.style.transform = '';
      return;
    }
    const navH = nav.offsetHeight;
    // In flow the nav already moves −y. Offset it so its position is −p·navH.
    nav.style.transform = `translateY(${Math.min(y, dist) - p * navH}px)`;
  }
}
