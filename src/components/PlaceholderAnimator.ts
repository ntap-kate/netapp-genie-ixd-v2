/**
 * PlaceholderAnimator
 * ---------------------------------------------------------------------------
 * Animates the suggested questions in the Genie box (AI page only). It draws
 * into an overlay on top of the textarea; the native placeholder is made
 * transparent so the two never double up.
 *
 * Word rise: each question's words lift in one by one, hold, then fade away
 * together before the next question arrives.
 */
import gsap from 'gsap';

export const PH_QUESTIONS = [
  'What AI workloads are you building today?',
  'How can NetApp help protect and mobilize your AI data?',
  'How can NetApp help keep your AI GPUs fully utilized?',
];

export class PlaceholderAnimator {
  private index = 0;
  private run = 0; // bumps to cancel in-flight loops
  private tl: gsap.core.Timeline | gsap.core.Tween | null = null;
  private timer = 0;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly host: HTMLElement) {}

  start(): void {
    this.stop();
    this.index = 0;
    if (this.reduced) {
      this.host.textContent = PH_QUESTIONS[0];
      return;
    }
    void this.cycle(this.run);
  }

  stop(): void {
    this.run++;
    this.tl?.kill();
    window.clearTimeout(this.timer);
    this.host.innerHTML = '';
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
        await this.rise(q, id);
      }
    } catch {
      /* cancelled */
    }
  }

  private async rise(q: string, id: number): Promise<void> {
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
