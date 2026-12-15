/**
 * Console
 * ---------------------------------------------------------------------------
 * "NetApp Console" section (Figma 398:14749). One pinned frame: the copy on the left and the console UI on the
 * right both SWAP in place as you scroll (nothing scrolls past), like a slideshow driven by the scroll bar.
 *
 * Each swap is one scrubbed timeline, so it is as smooth as the scroll itself (and plays backwards):
 *   - the outgoing copy lifts and fades while the incoming copy settles up into place
 *   - the outgoing UI eases up and fades while the incoming UI rises in with a slight scale — they overlap, so there
 *     is never an empty moment
 * The progress rail + counter work like the earlier ones: one line, 1/3 → full, with 01/03 → 03/03.
 */
import gsap from 'gsap';

const T = 3; // timeline length; the swaps happen around 1.0 and 2.0

export class Console {
  mount(): void {
    const root = document.querySelector<HTMLElement>('#console');
    if (!root) return;
    const steps = Array.from(root.querySelectorAll<HTMLElement>('.console__step'));
    const slides = Array.from(root.querySelectorAll<HTMLElement>('.console__slide'));
    const fill = root.querySelector<HTMLElement>('.console__rail i');
    const count = root.querySelector<HTMLElement>('.console__count');
    if (!steps.length || steps.length !== slides.length || !fill || !count) return;

    // The pinned UI leans a few degrees toward the pointer, like the dashboard window in "One platform".
    const panel = root.querySelector<HTMLElement>('.console__panel');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (panel && fine && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.addEventListener('pointermove', (e) => {
        const r = panel.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        panel.style.setProperty('--ty', `${(nx * 6).toFixed(2)}deg`);
        panel.style.setProperty('--tx', `${(-ny * 5).toFixed(2)}deg`);
      });
      panel.addEventListener('pointerleave', () => {
        panel.style.setProperty('--ty', '0deg');
        panel.style.setProperty('--tx', '0deg');
      });
    }

    const n = steps.length;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wide = window.matchMedia('(min-width: 901px)');

    // Start state: first step + UI showing.
    gsap.set(steps, { autoAlpha: 0, y: 0 });
    gsap.set(slides, { autoAlpha: 0, y: 16, scale: 0.985 });
    gsap.set(steps[0], { autoAlpha: 1 });
    gsap.set(slides[0], { autoAlpha: 1, y: 0, scale: 1 });
    if (reduced || !wide.matches) {
      gsap.set(steps, { clearProps: 'all' });
      return;
    }

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 1.2, invalidateOnRefresh: true },
    });

    for (let i = 0; i < n - 1; i++) {
      const at = 1 + i; // centre of this swap
      // copy: out/in with a short overlap
      tl.to(steps[i], { autoAlpha: 0, y: -16, duration: 0.4, ease: 'power1.in' }, at - 0.4);
      tl.fromTo(steps[i + 1], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' }, at - 0.02);
      // UI: the old card is almost gone before the new one is really there (a small overlap only), so two dashboards
      // never show through each other; the new card then rises and settles
      tl.to(slides[i], { autoAlpha: 0, y: -12, scale: 0.992, duration: 0.45, ease: 'power1.in' }, at - 0.45);
      tl.fromTo(slides[i + 1], { autoAlpha: 0, y: 16, scale: 0.985 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.65, ease: 'power2.out' }, at - 0.12);
    }
    tl.set({}, {}, T);

    // Rail: 1/3 → full, continuous; counter follows the step in focus.
    gsap.set(fill, { scaleX: 1 / n });
    tl.fromTo(fill, { scaleX: 1 / n }, { scaleX: 1, duration: n - 1, ease: 'none' }, 0.5);
    const idx = { v: 0 };
    tl.to(idx, {
      v: n - 1,
      duration: n - 1,
      ease: 'none',
      onUpdate: () => (count.textContent = `${String(Math.round(idx.v) + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`),
    }, 0.5);
  }
}
