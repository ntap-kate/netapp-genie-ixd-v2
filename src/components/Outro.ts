/**
 * Outro (Limitless AI)
 * ---------------------------------------------------------------------------
 * The mirror of the Welcome slide: a pinned frame at the end of the light page.
 * The dark art replaces the light page, then "Limitless AI" and the three lines
 * rise in. Same logic as dark → light: the background changes first, the text
 * follows once it has mostly landed, and the whole thing is compact (~140vh of
 * scroll) so it never feels drawn out.
 *
 * The background change can be soft (parallax crossfade) or one of the hard
 * styles in transitions.ts — chosen separately from the dark → light change.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hardReveal, readTx, resetReveal, type TxMode } from './transitions';

const T = 1.6; // timeline length (1 unit ≈ 100vh of scroll)

export class Outro {
  private root!: HTMLElement;
  private tl!: gsap.core.Timeline;
  private tx: gsap.core.Timeline | null = null;
  private words: HTMLElement[] = [];
  private navAt = 0.35;
  private reduced = false;

  mount(): void {
    const root = document.querySelector<HTMLElement>('#dark-end');
    if (!root) return;
    this.root = root;
    const pin = root.querySelector<HTMLElement>('.limit__pin');
    const light = root.querySelector<HTMLElement>('.limit__light');
    const art = root.querySelector<HTMLElement>('.limit__art');
    const title = root.querySelector<HTMLElement>('.limit__title');
    const sub = root.querySelector<HTMLElement>('.limit__sub');
    const blocks = Array.from(root.querySelectorAll<HTMLElement>('.limit-block'));
    if (!pin || !light || !art || !title || !sub) return;

    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.words = this.splitWords(title);

    if (this.reduced) {
      gsap.set(light, { autoAlpha: 0 });
      gsap.set(art, { autoAlpha: 1 });
      gsap.set([title, sub], { autoAlpha: 1 });
      root.dataset.navTheme = 'dark';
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

  /** (Re)builds the whole transition for a style. Safe to call again when the style changes. */
  private build(mode: TxMode): void {
    const root = this.root;
    const light = root.querySelector<HTMLElement>('.limit__light')!;
    const art = root.querySelector<HTMLElement>('.limit__art')!;
    const orb = root.querySelector<HTMLElement>('.limit__orb');
    const title = root.querySelector<HTMLElement>('.limit__title')!;
    const sub = root.querySelector<HTMLElement>('.limit__sub')!;

    if (this.tx) {
      this.tl.remove(this.tx);
      this.tx.kill();
    }
    // neutral baseline
    resetReveal(light);
    resetReveal(art);
    gsap.set([light, art], { clearProps: 'opacity,visibility' });
    gsap.set(art, { opacity: 0 }); // CSS default; the style decides how it arrives
    if (orb) gsap.set(orb, { clearProps: 'transform' });
    gsap.set(this.words, { clearProps: 'all' });
    gsap.set([title, sub], { clearProps: 'transform' });

    const tx = gsap.timeline({ defaults: { ease: 'none' } });
    this.tx = tx;
    this.tl.add(tx, 0);

    let words = 0.6;
    let subAt = 0.9;
    if (mode === 'soft') {
      // Light page drifts up and dissolves; dark art rises in (short rise + a touch of scale, so its top edge never shows).
      tx.fromTo(light, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.8, ease: 'sine.inOut' }, 0);
      tx.fromTo(light, { yPercent: 0 }, { yPercent: -7, duration: 1.1, ease: 'sine.inOut' }, 0);
      gsap.set(art, { autoAlpha: 0, y: () => (36 * window.innerWidth) / 1600, scale: 1.05, transformOrigin: '50% 100%' });
      tx.to(art, { autoAlpha: 1, duration: 0.8, ease: 'sine.inOut' }, 0.03);
      tx.to(art, { y: 0, scale: 1, duration: 1.1, ease: 'sine.out' }, 0);
      this.navAt = 0.4;
    } else {
      // Hard styles: the dark art arrives with a crisp edge over the light page.
      gsap.set(light, { autoAlpha: 1 });
      tx.fromTo(light, { yPercent: 0 }, { yPercent: -4, duration: 0.7, ease: 'power1.inOut' }, 0.05);
      hardReveal(tx, mode, art, 0.05, 0.65);
      words = 0.45;
      subAt = 0.72;
      this.navAt = 0.3;
    }
    if (orb) {
      gsap.set(orb, { scale: 0.94, transformOrigin: '50% 50%' });
      tx.to(orb, { scale: 1, duration: 1.0, ease: 'sine.out' }, 0.15);
    }

    gsap.set([title, sub], { autoAlpha: 1 });
    gsap.set(this.words, { autoAlpha: 0, y: 28 });
    gsap.set(sub, { autoAlpha: 0, y: 20 });
    tx.to(this.words, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.1, ease: 'power2.out' }, words);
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
