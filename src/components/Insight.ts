/**
 * Insight — the NetApp INSIGHT video (Figma 413:26547 → 413:26585)
 * ---------------------------------------------------------------------------
 * Modelled on rivian.com/technology: the video starts as a cut-out on a white page — here, seen through the letters of
 * INSIGHT — and as you scroll it opens up to fill the screen. The cut-out is an SVG mask (the Figma letter shapes) plus a
 * rectangle that grows from the centre; the picture inside also eases from a zoomed-out view to full size. Once it is
 * full screen the copy, logo, play button and the "99x" (counting up) arrive.
 *
 * The media is a poster image for now. To make it a real video, swap the <img class="insight__media"> for
 * <video class="insight__media" data-video="insight/….mp4" autoplay muted loop playsinline poster="…">.
 * One scrubbed timeline, so it plays both ways.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mediaUrl } from '../utils/assets';

const UNIT = 0.88;
const LETTERS_W = 780; // Figma: the INSIGHT group is 779.99 × 265.3 on a 1600 × 930 frame

export class Insight {
  private root!: HTMLElement;
  private pin!: HTMLElement;
  private tl: gsap.core.Timeline | null = null;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private resizeT = 0;

  mount(): void {
    const root = document.querySelector<HTMLElement>('#insight');
    if (!root) return;
    this.root = root;
    this.pin = root.querySelector<HTMLElement>('.insight__pin')!;
    root.style.setProperty('--letters', `url('${mediaUrl('insight/letters.svg')}')`);
    this.build();
    window.addEventListener('resize', () => {
      window.clearTimeout(this.resizeT);
      this.resizeT = window.setTimeout(() => {
        this.build();
        ScrollTrigger.refresh();
      }, 250);
    });
  }

  private build(): void {
    const root = this.root;
    const q = <E extends HTMLElement>(s: string): E => root.querySelector<E>(s)!;
    const video = q('.insight__video');
    const media = q('.insight__media');
    const shade = q('.insight__shade');
    const logo = q('.insight__logo');
    const lines = Array.from(root.querySelectorAll<HTMLElement>('.insight__line'));
    const lead = q('.insight__lead');
    const rule = q('.insight__rule');
    const num = q('.insight__num');
    const copy = q('.insight__copy');
    const cta = q('.insight__cta');
    const play = q('.insight__play');
    const counter = q('[data-count]');

    if (this.tl) {
      this.tl.scrollTrigger?.kill();
      this.tl.kill();
      this.tl = null;
    }
    gsap.set([video, media, shade, logo, ...lines, lead, rule, num, copy, cta, play], { clearProps: 'all' });

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fit = Math.min(vw / 1600, vh / 930);
    const base = LETTERS_W * fit;
    const U = UNIT * vh;

    const setMask = (k: number, letters = 1): void => {
      video.style.setProperty('--lw', `${(base * letters * (1 + 0.4 * k)).toFixed(1)}px`);
      video.style.setProperty('--rw', `${(k * (vw + 8)).toFixed(1)}px`);
      video.style.setProperty('--rh', `${(k * (vh + 8)).toFixed(1)}px`);
    };

    if (this.reduced) {
      this.pin.style.height = '100vh';
      setMask(1);
      gsap.set(video, { opacity: 1 });
      gsap.set([shade, logo, ...lines, lead, rule, num, copy, cta, play], { opacity: 1 });
      counter.textContent = counter.dataset.count ?? '99';
      this.root.dataset.navTheme = 'dark';
      return;
    }

    // ---- timeline layout (units) ----
    const EX = 1.3; // the video starts to open
    const EXD = 1.7; // …over this long
    const TXT = EX + EXD - 0.35; // copy arrives as it finishes
    const T = TXT + 1.9;
    this.pin.style.height = `${vh + T * U}px`;

    const k = { v: 0 };
    const intro = { v: 0 };
    setMask(0, 0.92);

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: this.pin,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.4,
        onUpdate: (self) => {
          this.root.dataset.navTheme = self.progress * T >= EX + EXD * 0.45 ? 'dark' : 'light';
        },
      },
    });
    tl.set({}, {}, T);
    this.tl = tl;

    // the letters appear (a touch smaller, then settle to full size)
    gsap.set(video, { opacity: 0 });
    tl.to(video, { opacity: 1, duration: 0.7, ease: 'sine.inOut' }, 0.1);
    tl.to(intro, { v: 1, duration: 0.9, ease: 'power2.out', onUpdate: () => setMask(k.v, 0.92 + 0.08 * intro.v) }, 0.1);

    // the video opens: letters grow a little while a rectangle grows out of the middle; the picture eases to full size
    gsap.set(media, { scale: 0.78 });
    tl.to(k, { v: 1, duration: EXD, ease: 'power2.inOut', onUpdate: () => setMask(k.v, 0.92 + 0.08 * intro.v) }, EX);
    tl.to(media, { scale: 1, duration: EXD, ease: 'power2.inOut' }, EX);

    // copy
    gsap.set([logo, lead, copy, cta, num], { opacity: 0 });
    gsap.set(lines, { opacity: 0, y: 36 });
    gsap.set(play, { opacity: 0, scale: 0.8 });
    gsap.set(rule, { opacity: 0, scaleY: 0 });
    gsap.set([lead, copy], { y: 24 });
    gsap.set(cta, { y: 24 });
    counter.textContent = '0';
    tl.fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'sine.inOut' }, TXT - 0.1);
    tl.to(logo, { opacity: 1, duration: 0.7, ease: 'sine.out' }, TXT);
    tl.to(lines, { opacity: 1, y: 0, duration: 0.75, stagger: 0.14, ease: 'sine.out' }, TXT + 0.1);
    tl.to(lead, { opacity: 1, y: 0, duration: 0.7, ease: 'sine.out' }, TXT + 0.45);
    tl.to(play, { opacity: 1, scale: 1, duration: 0.7, ease: 'power2.out' }, TXT + 0.4);
    tl.to(rule, { opacity: 1, scaleY: 1, duration: 0.7, ease: 'sine.out' }, TXT + 0.45);
    tl.to(num, { opacity: 1, duration: 0.5, ease: 'sine.out' }, TXT + 0.55);
    const o = { v: 0 };
    tl.to(o, { v: Number(counter.dataset.count ?? '99'), duration: 1.0, ease: 'power2.out', onUpdate: () => (counter.textContent = String(Math.round(o.v))) }, TXT + 0.55);
    tl.to(copy, { opacity: 1, y: 0, duration: 0.7, ease: 'sine.out' }, TXT + 0.85);
    tl.to(cta, { opacity: 1, y: 0, duration: 0.7, ease: 'sine.out' }, TXT + 1.0);
  }
}
