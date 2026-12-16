/**
 * More — the resources carousel and the test-drive form (Figma 413:26960)
 * ---------------------------------------------------------------------------
 *   - content eases up as it enters (the page's "Calm" motion), like the light sections above
 *   - carousel: arrows slide the track one slide at a time; the purple progress thumb follows
 *   - tabs (Register / Sign In): the grey pill glides to the tab you point at, and back to the active one when you leave
 *   - Next steps FAQ: one answer open at a time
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
    this.faq();

    // Next steps arrives with a hard wipe: the photo background's edge sweeps up the screen over the form
    const layers = root.querySelector<HTMLElement>('.next__layers');
    if (layers) {
      if (this.reduced) layers.style.clipPath = 'none';
      else
        gsap.fromTo(
          layers,
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power1.inOut', scrollTrigger: { trigger: '#next', start: 'top 100%', end: 'top 35%', scrub: 0.8 } }
        );
    }
  }

  private reveals(): void {
    if (this.reduced) return;
    const m = motion();
    this.root.querySelectorAll<HTMLElement>('.rv').forEach((el) => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: m.y },
        // Resources arrives as INSIGHT dissolves (like a slide): its heading starts the moment it is uncovered
        { autoAlpha: 1, y: 0, duration: m.dur, ease: m.ease, scrollTrigger: { trigger: el, start: el.closest('#resources') ? 'top 92%' : 'top 88%', once: true } }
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

  private faq(): void {
    const items = Array.from(this.root.querySelectorAll<HTMLElement>('[data-faq] .faq__item'));
    items.forEach((item) => {
      const head = item.querySelector<HTMLButtonElement>('.faq__head');
      head?.addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        items.forEach((o) => {
          o.classList.remove('is-open');
          o.querySelector('.faq__head')?.setAttribute('aria-expanded', 'false');
        });
        if (open) {
          item.classList.add('is-open');
          head.setAttribute('aria-expanded', 'true');
        }
      });
    });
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
        moveTo(t);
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
