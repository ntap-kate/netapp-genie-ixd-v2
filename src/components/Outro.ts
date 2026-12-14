/**
 * Outro (Limitless AI)
 * ---------------------------------------------------------------------------
 * The mirror of the Welcome slide. A pinned frame at the end of the light page:
 *   - the light layer drifts up and fades out (grain, white page)
 *   - the dark art rises into place from slightly below and fades in
 *   - once it is mostly dark, "Limitless AI" and the three lines rise in
 * One scrubbed timeline, same easing family as the dark → light slide, so the
 * two transitions feel like a pair. After the pin releases, the three link
 * blocks ease in as they enter. Under reduced motion it simply shows the end state.
 */
import gsap from 'gsap';

const T = 2; // timeline length in units

export class Outro {
  mount(): void {
    const root = document.querySelector<HTMLElement>('#dark-end');
    if (!root) return;
    const pin = root.querySelector<HTMLElement>('.limit__pin');
    const light = root.querySelector<HTMLElement>('.limit__light');
    const art = root.querySelector<HTMLElement>('.limit__art');
    const orb = root.querySelector<HTMLElement>('.limit__orb');
    const title = root.querySelector<HTMLElement>('.limit__title');
    const sub = root.querySelector<HTMLElement>('.limit__sub');
    const blocks = Array.from(root.querySelectorAll<HTMLElement>('.limit-block'));
    if (!pin || !light || !art || !title || !sub) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const words = this.splitWords(title);

    if (reduced) {
      gsap.set(light, { autoAlpha: 0 });
      gsap.set(art, { autoAlpha: 1 });
      gsap.set([title, sub], { autoAlpha: 1 });
      root.dataset.navTheme = 'dark';
      return;
    }

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: pin,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.4,
        onUpdate: (self) => {
          root.dataset.navTheme = self.progress * T >= 0.55 ? 'dark' : 'light';
        },
      },
    });

    // Light page: drifts up and dissolves.
    tl.to(light, { autoAlpha: 0, duration: 1.2, ease: 'sine.inOut' }, 0);
    tl.to(light, { yPercent: -7, duration: 1.6, ease: 'sine.inOut' }, 0);
    // Dark art: rises in from a little below.
    // (A short rise + a touch of scale. The rise stays within the art's own 42-px top margin, so its
    // top edge can never show; the scale gives the rest of the parallax feel.)
    gsap.set(art, { autoAlpha: 0, y: () => (36 * window.innerWidth) / 1600, scale: 1.05, transformOrigin: '50% 100%' });
    tl.to(art, { autoAlpha: 1, duration: 1.2, ease: 'sine.inOut' }, 0.05);
    tl.to(art, { y: 0, scale: 1, duration: 1.6, ease: 'sine.out' }, 0);
    if (orb) {
      gsap.set(orb, { scale: 0.94, transformOrigin: '50% 50%' });
      tl.to(orb, { scale: 1, duration: 1.6, ease: 'sine.out' }, 0.2);
    }

    // Text arrives once the dark is mostly in (same order as the other slides).
    gsap.set([title, sub], { autoAlpha: 1 });
    gsap.set(words, { autoAlpha: 0, y: 28 });
    gsap.set(sub, { autoAlpha: 0, y: 20 });
    tl.to(words, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.12, ease: 'power2.out' }, 0.95);
    tl.to(sub, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 1.35);
    tl.set({}, {}, T);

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
