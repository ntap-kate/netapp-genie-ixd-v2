/**
 * More — the resources carousel and the test-drive form (Figma 413:26960)
 * ---------------------------------------------------------------------------
 *   - content eases up as it enters (the page's "Calm" motion), like the light sections above
 *   - carousel: arrows slide the track one slide at a time; the purple progress thumb follows
 *   - tabs (Register / Sign In): the grey pill slides to the active tab; with the "glide" hover option it also follows the pointer
 *   - hover options for tabs and fields are CSS, switched by data-tabh / data-formh (Design options panel)
 */
import gsap from 'gsap';
import { motion } from './Motion';

export class More {
  private root!: HTMLElement;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  mount(): void {
    const root = document.querySelector<HTMLElement>('#more');
    if (!root) return;
    this.root = root;
    this.reveals();
    this.carousel();
    this.tabs();

    const td = root.querySelector<HTMLElement>('#testdrive')!;
    td.dataset.tabh = localStorage.getItem('opt-tabh') ?? 'glide';
    td.dataset.formh = localStorage.getItem('opt-formh') ?? 'draw';
    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => {
      if (e.detail.key === 'tabh') td.dataset.tabh = e.detail.value;
      if (e.detail.key === 'formh') td.dataset.formh = e.detail.value;
    }) as EventListener);
  }

  private reveals(): void {
    if (this.reduced) return;
    const m = motion();
    this.root.querySelectorAll<HTMLElement>('.rv').forEach((el) => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: m.y },
        { autoAlpha: 1, y: 0, duration: m.dur, ease: m.ease, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }
      );
    });
  }

  private carousel(): void {
    const track = this.root.querySelector<HTMLElement>('[data-res-track]');
    const bar = this.root.querySelector<HTMLElement>('[data-res-bar]');
    const prev = this.root.querySelector<HTMLButtonElement>('[data-res="prev"]');
    const next = this.root.querySelector<HTMLButtonElement>('[data-res="next"]');
    if (!track || !bar || !prev || !next) return;
    const n = track.children.length;
    let i = 0;
    const go = (to: number): void => {
      i = Math.max(0, Math.min(n - 1, to));
      track.style.transform = `translateX(${-i * 100}%)`;
      bar.style.transform = `translateX(${i * 100}%)`;
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
    };
    prev.addEventListener('click', () => go(i - 1));
    next.addEventListener('click', () => go(i + 1));
    go(0);
  }

  private tabs(): void {
    const wrap = this.root.querySelector<HTMLElement>('[data-tabs]');
    const pill = wrap?.querySelector<HTMLElement>('.td-tabs__pill');
    if (!wrap || !pill) return;
    const tabs = Array.from(wrap.querySelectorAll<HTMLButtonElement>('.td-tab'));
    const moveTo = (t: HTMLElement): void => {
      pill.style.width = `${t.offsetWidth}px`;
      pill.style.transform = `translateX(${t.offsetLeft}px)`;
    };
    const active = (): HTMLButtonElement => tabs.find((t) => t.classList.contains('is-on')) ?? tabs[0];
    tabs.forEach((t) => {
      t.addEventListener('click', () => {
        tabs.forEach((o) => {
          o.classList.toggle('is-on', o === t);
          o.setAttribute('aria-selected', String(o === t));
        });
        moveTo(t);
      });
      t.addEventListener('pointerenter', () => {
        if (this.root.querySelector<HTMLElement>('#testdrive')?.dataset.tabh === 'glide') moveTo(t);
      });
    });
    wrap.addEventListener('pointerleave', () => moveTo(active()));
    const place = (): void => {
      pill.style.transition = 'none';
      moveTo(active());
      void pill.offsetWidth;
      pill.style.transition = '';
    };
    place();
    window.addEventListener('resize', place);
    document.fonts?.ready.then(place);
  }
}
