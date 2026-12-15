/**
 * Console
 * ---------------------------------------------------------------------------
 * "NetApp Console" section (Figma 398:14749), same idea as rivian.com/technology:
 * the copy on the left scrolls, the console UI on the right stays pinned and swaps
 * as each step reaches the middle of the screen.
 *
 * The progress rail + counter work like the earlier ones on this page: one line that
 * fills across the steps, with a 01/03 counter. Here the fill runs 1/3 → 2/3 → 3/3 as
 * each step is reached (Figma: 70px, 140px, full of a 211px rail).
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export class Console {
  mount(): void {
    const root = document.querySelector<HTMLElement>('#console');
    if (!root) return;
    const steps = Array.from(root.querySelectorAll<HTMLElement>('.console__step'));
    const slides = Array.from(root.querySelectorAll<HTMLElement>('.console__slide'));
    const fill = root.querySelector<HTMLElement>('.console__rail i');
    const count = root.querySelector<HTMLElement>('.console__count');
    if (!steps.length || !slides.length || !fill || !count) return;

    const n = steps.length;
    let current = -1;

    const apply = (idx: number): void => {
      if (idx === current) return;
      current = idx;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      slides.forEach((s, i) => s.classList.toggle('is-on', i === idx));
      count.textContent = `${String(idx + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`;
    };
    apply(0);

    ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const t = self.progress; // 0 → 1 across the steps
        const idx = Math.min(n - 1, Math.max(0, Math.round(t * (n - 1))));
        apply(idx);
        // 1/3 at the first step, full at the last; continuous in between.
        fill.style.transform = `scaleX(${((1 + t * (n - 1)) / n).toFixed(4)})`;
      },
      onLeaveBack: () => {
        apply(0);
        fill.style.transform = `scaleX(${(1 / n).toFixed(4)})`;
      },
    });
  }
}
