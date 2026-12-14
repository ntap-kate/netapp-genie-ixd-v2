/**
 * PlaceholderAnimator
 * ---------------------------------------------------------------------------
 * Animates the suggested questions in the Genie box (AI page only). It draws
 * into an overlay that sits on top of the textarea; the native placeholder is
 * made transparent so the two never double up. Four styles to choose from:
 *   type  — types the question, holds, deletes it
 *   roll  — questions slide up through a mask, like a ticker
 *   blur  — soft crossfade with a blur in/out
 *   words — words rise in one by one, then fade away together
 */
import gsap from 'gsap';

export type PhStyle = 'type' | 'roll' | 'blur' | 'words';

export const PH_QUESTIONS = [
  'What AI workloads are you building today?',
  'How can NetApp help protect and mobilize your AI data?',
  'How can NetApp help keep your AI GPUs fully utilized?',
];

export class PlaceholderAnimator {
  private style: PhStyle = 'type';
  private index = 0;
  private run = 0; // bumps to cancel in-flight loops
  private tl: gsap.core.Timeline | gsap.core.Tween | null = null;
  private timer = 0;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly host: HTMLElement) {}

  setStyle(style: PhStyle): void {
    this.style = style;
    this.restart();
  }

  start(): void {
    this.restart();
  }

  stop(): void {
    this.run++;
    this.tl?.kill();
    window.clearTimeout(this.timer);
    this.host.innerHTML = '';
  }

  private restart(): void {
    this.stop();
    this.index = 0;
    if (this.reduced) {
      this.host.textContent = PH_QUESTIONS[0];
      return;
    }
    const id = this.run;
    this.host.dataset.style = this.style;
    this.cycle(id);
  }

  private wait(ms: number, id: number): Promise<void> {
    return new Promise<void>((res) => {
      this.timer = window.setTimeout(() => res(), ms);
    }).then(() => {
      if (id !== this.run) throw new Error('cancelled');
    });
  }

  private play(tween: gsap.core.Timeline | gsap.core.Tween, id: number): Promise<void> {
    this.tl = tween;
    return new Promise<void>((res, rej) => {
      tween.eventCallback('onComplete', () => (id === this.run ? res() : rej(new Error('cancelled'))));
    });
  }

  private async cycle(id: number): Promise<void> {
    try {
      while (id === this.run) {
        const q = PH_QUESTIONS[this.index % PH_QUESTIONS.length];
        this.index++;
        switch (this.style) {
          case 'type': await this.doType(q, id); break;
          case 'roll': await this.doRoll(q, id); break;
          case 'blur': await this.doBlur(q, id); break;
          case 'words': await this.doWords(q, id); break;
        }
      }
    } catch {
      /* cancelled */
    }
  }

  // -- styles ---------------------------------------------------------------

  private async doType(q: string, id: number): Promise<void> {
    const host = this.host;
    host.innerHTML = '<span class="ph-text"></span><span class="ph-caret"></span>';
    const text = host.querySelector<HTMLElement>('.ph-text')!;
    const state = { n: 0 };
    await this.play(
      gsap.to(state, {
        n: q.length,
        duration: q.length * 0.042,
        ease: 'none',
        onUpdate: () => (text.textContent = q.slice(0, Math.round(state.n))),
      }),
      id
    );
    await this.wait(2400, id);
    await this.play(
      gsap.to(state, {
        n: 0,
        duration: q.length * 0.016,
        ease: 'none',
        onUpdate: () => (text.textContent = q.slice(0, Math.round(state.n))),
      }),
      id
    );
    await this.wait(350, id);
  }

  private async doRoll(q: string, id: number): Promise<void> {
    const host = this.host;
    const next = document.createElement('span');
    next.className = 'ph-line';
    next.textContent = q;
    const prev = host.querySelector<HTMLElement>('.ph-line');
    host.appendChild(next);
    const tl = gsap.timeline();
    if (prev) {
      tl.to(prev, { yPercent: -110, autoAlpha: 0, duration: 0.8, ease: 'power3.inOut' }, 0);
      tl.fromTo(next, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.inOut' }, 0.05);
    } else {
      tl.fromTo(next, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out' });
    }
    await this.play(tl, id);
    prev?.remove();
    await this.wait(2600, id);
  }

  private async doBlur(q: string, id: number): Promise<void> {
    const host = this.host;
    const next = document.createElement('span');
    next.className = 'ph-line ph-line--abs';
    next.textContent = q;
    const prev = host.querySelector<HTMLElement>('.ph-line');
    host.appendChild(next);
    const tl = gsap.timeline();
    if (prev) tl.to(prev, { autoAlpha: 0, filter: 'blur(8px)', duration: 0.9, ease: 'power2.inOut' }, 0);
    tl.fromTo(next, { autoAlpha: 0, filter: 'blur(8px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 1, ease: 'power2.out' }, prev ? 0.25 : 0);
    await this.play(tl, id);
    prev?.remove();
    await this.wait(2500, id);
  }

  private async doWords(q: string, id: number): Promise<void> {
    const host = this.host;
    host.innerHTML = '';
    const line = document.createElement('span');
    line.className = 'ph-line';
    q.split(' ').forEach((w, i, arr) => {
      const s = document.createElement('span');
      s.className = 'ph-word';
      s.textContent = w + (i < arr.length - 1 ? '\u00a0' : '');
      line.appendChild(s);
    });
    host.appendChild(line);
    const words = line.querySelectorAll<HTMLElement>('.ph-word');
    await this.play(
      gsap.fromTo(words, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.09 }),
      id
    );
    await this.wait(2200, id);
    await this.play(gsap.to(words, { autoAlpha: 0, y: -8, duration: 0.5, ease: 'power2.in', stagger: 0.03 }), id);
    await this.wait(250, id);
  }
}
