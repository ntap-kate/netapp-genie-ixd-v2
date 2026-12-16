/**
 * Extras — optional motion ideas for the AI page (all OFF by default; switched in the Design options panel)
 * ---------------------------------------------------------------------------
 *   hl     Headline reveal      off · word rise · line mask (words slide up out of a clip)
 *   glow   Light follows cursor a soft pool of light drifts across the textured background
 *   mag    Magnetic buttons     pills lean a few pixels toward the pointer as it approaches
 *   lines  Lines draw in        divider lines (FAQ, link rules, progress) draw themselves as they arrive
 *   drift  Photo drift          card photos glide slowly inside their frames as you scroll
 *   live   Living texture       the textured background breathes very slowly
 *   eb     Eyebrow rule         a short rule grows in front of each eyebrow label
 * Each choice is remembered (localStorage opt-<key>) and can be set by URL (?hl=mask). Nothing here runs unless switched on.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

type Hl = 'off' | 'rise' | 'mask';
const HL_TARGETS = '.res__title, .td__title, .next__title, .faq__title, .next__sub, .f-title, .f-display--stack';
const MAG_TARGETS = '.btn-pill, .speed-btn, .td-submit, .res-btn, .limit-btn';
const DRIFT_TARGETS = '.res-big__bg img, .res-small__img img, .next-card__bg img, .ind-card img';

export class Extras {
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private hlOriginals = new Map<HTMLElement, string>();
  private hlTriggers: ScrollTrigger[] = [];
  private glowEl: HTMLElement | null = null;
  private glowOn = false;
  private gx = innerWidth / 2;
  private gy = innerHeight / 2;
  private tx = this.gx;
  private ty = this.gy;
  private magOn = false;
  private driftOn = false;
  private ebIO: IntersectionObserver | null = null;
  private linesIO: IntersectionObserver | null = null;

  mount(): void {
    if (!document.body.classList.contains('page-ai')) return;
    window.addEventListener('design-option', ((e: CustomEvent<{ key: string; value: string }>) => this.apply(e.detail.key, e.detail.value)) as EventListener);
    window.addEventListener('pointermove', (e) => this.onPointer(e), { passive: true });
    requestAnimationFrame(() => this.tick());
  }

  private apply(key: string, value: string): void {
    const on = value === 'on';
    switch (key) {
      case 'hl':
        return this.headlines(value as Hl);
      case 'glow':
        this.glowOn = on;
        return this.ensureGlow();
      case 'mag':
        this.magOn = on;
        document.body.dataset.mag = on ? 'on' : 'off';
        if (!on) document.querySelectorAll<HTMLElement>(MAG_TARGETS).forEach((b) => b.style.removeProperty('--mx') && b.style.removeProperty('--my'));
        return;
      case 'lines':
        document.body.dataset.lines = on ? 'on' : 'off';
        return this.observe('lines', on, '.faq, .next__side, .welcome-links, .res__progress, .foot__bottom, .td-form');
      case 'drift':
        this.driftOn = on;
        document.body.dataset.drift = on ? 'on' : 'off';
        return;
      case 'live':
        document.body.dataset.live = on ? 'on' : 'off';
        return;
      case 'eb':
        document.body.dataset.eb = on ? 'on' : 'off';
        return this.observe('eb', on, '.tag, .next-link__tag, .res-tag, .td__label, .foot__head');
    }
  }

  // ---- Headline reveal --------------------------------------------------------------------------------------------
  private headlines(mode: Hl): void {
    this.hlTriggers.forEach((t) => t.kill());
    this.hlTriggers = [];
    this.hlOriginals.forEach((html, el) => (el.innerHTML = html));
    this.hlOriginals.clear();
    if (mode === 'off' || this.reduced) return;

    document.querySelectorAll<HTMLElement>(HL_TARGETS).forEach((el) => {
      this.hlOriginals.set(el, el.innerHTML);
      const words: HTMLElement[] = [];
      const walk = (node: Node): void => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === Node.TEXT_NODE) {
            const parts = (n.textContent ?? '').split(/(\s+)/);
            const frag = document.createDocumentFragment();
            parts.forEach((p) => {
              if (!p) return;
              if (/^\s+$/.test(p)) return void frag.appendChild(document.createTextNode(' '));
              const inner = document.createElement('span');
              inner.className = 'xw__i';
              inner.textContent = p;
              if (mode === 'mask') {
                const wrap = document.createElement('span');
                wrap.className = 'xw';
                wrap.appendChild(inner);
                frag.appendChild(wrap);
              } else {
                inner.classList.add('xw__r');
                frag.appendChild(inner);
              }
              words.push(inner);
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === Node.ELEMENT_NODE && (n as HTMLElement).tagName !== 'BR') walk(n);
        });
      };
      walk(el);
      if (!words.length) return;
      gsap.set(words, mode === 'mask' ? { yPercent: 115 } : { autoAlpha: 0, y: 26 });
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () =>
          gsap.to(words, mode === 'mask' ? { yPercent: 0, duration: 1.1, ease: 'power3.out', stagger: 0.07 } : { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out', stagger: 0.06 }),
      });
      this.hlTriggers.push(st);
    });
  }

  // ---- Light follows cursor ---------------------------------------------------------------------------------------
  private ensureGlow(): void {
    if (!this.glowEl) {
      this.glowEl = document.createElement('div');
      this.glowEl.className = 'fx-glow';
      this.glowEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(this.glowEl);
    }
    this.glowEl.style.display = this.glowOn ? '' : 'none';
  }

  private onPointer(e: PointerEvent): void {
    this.tx = e.clientX;
    this.ty = e.clientY;
    if (this.magOn) {
      document.querySelectorAll<HTMLElement>(MAG_TARGETS).forEach((b) => {
        const r = b.getBoundingClientRect();
        if (r.width === 0 || r.bottom < -80 || r.top > innerHeight + 80) return;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const near = Math.abs(dx) < r.width / 2 + 70 && Math.abs(dy) < r.height / 2 + 60;
        const k = near ? 0.16 : 0;
        const clamp = (v: number): number => Math.max(-7, Math.min(7, v));
        b.style.setProperty('--mx', `${clamp(dx * k).toFixed(1)}px`);
        b.style.setProperty('--my', `${clamp(dy * k).toFixed(1)}px`);
      });
    }
  }

  private tick(): void {
    requestAnimationFrame(() => this.tick());
    if (this.glowOn && this.glowEl) {
      this.gx += (this.tx - this.gx) * 0.07;
      this.gy += (this.ty - this.gy) * 0.07;
      const amb = document.querySelector<HTMLElement>('.flow__ambient');
      const vis = amb ? Number(amb.style.opacity || 0) : 0; // only over the textured light sections
      this.glowEl.style.opacity = (0.9 * vis).toFixed(3);
      this.glowEl.style.setProperty('--gx', `${this.gx.toFixed(0)}px`);
      this.glowEl.style.setProperty('--gy', `${this.gy.toFixed(0)}px`);
    }
    if (this.driftOn) {
      const vh = innerHeight;
      document.querySelectorAll<HTMLElement>(DRIFT_TARGETS).forEach((img) => {
        const r = (img.parentElement ?? img).getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = (r.top + r.height / 2) / vh - 0.5; // −0.5 … 0.5 through the viewport
        img.style.setProperty('--drift', `${(-p * 46).toFixed(1)}px`);
      });
    }
  }

  // ---- "in view" flags for lines / eyebrow rules --------------------------------------------------------------
  private observe(which: 'lines' | 'eb', on: boolean, selector: string): void {
    const cls = which === 'lines' ? 'is-in' : 'eb-in';
    const prev = which === 'lines' ? this.linesIO : this.ebIO;
    prev?.disconnect();
    if (!on) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) en.target.classList.add(cls);
        }),
      { threshold: 0.25 }
    );
    document.querySelectorAll<HTMLElement>(selector).forEach((el, i) => {
      el.style.setProperty('--d', `${(i % 8) * 0.07}s`);
      io.observe(el);
    });
    if (which === 'lines') this.linesIO = io;
    else this.ebIO = io;
  }
}
