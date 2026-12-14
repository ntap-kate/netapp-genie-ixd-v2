/**
 * AIPrompt
 * ---------------------------------------------------------------------------
 * The sticky AI prompt box floating at the bottom of the viewport (z-index 30).
 *
 * Three size states, each set via GSAP inline height on the textarea:
 *   huge  (initial, Figma "prompt-bubble-lg" 216px box)
 *   large (3 rows = 75px)           — collapsed by ScrollTrigger on first scroll
 *                                     past the hero; never returns to huge
 *   small (1 row = 25px)            — toggled by the collapse/expand control;
 *                                     the box becomes a single line (sparkle ·
 *                                     text · send · toggle), chip hidden
 *
 * Transitions:
 *   huge  → large  : ScrollTrigger fires once when the hero bottom passes 70% vp
 *   large → small  : user clicks collapse button
 *   small → large  : user clicks expand button
 *   huge  → large  : also fires if user clicks the toggle while still huge,
 *                    or when any modal opens (leaveHuge(), wired in main.ts)
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { iconUrl } from '../utils/assets';

type SizeState = 'huge' | 'large' | 'small';

export class AIPrompt {
  readonly el: HTMLDivElement;
  readonly textarea: HTMLTextAreaElement;
  private readonly sizeToggle: HTMLButtonElement;
  private readonly sizeToggleIcon: HTMLImageElement;
  private readonly sendBtn: HTMLButtonElement;
  private sizeState: SizeState = 'huge';
  private readonly glow: HTMLDivElement;

  /** Pixel heights for each state (line-height 25px × n lines). */
  private readonly HEIGHTS: Record<SizeState, number> = {
    huge: 126,
    large: 90,
    small: 30,
  };

  /** Wired by main.ts; receives the submitted prompt text. */
  onSubmit: (text: string) => void = () => {};

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'ai-prompt is-huge';
    this.el.innerHTML = `
      <div class="ai-prompt__top">
        <span class="prompt-icon" aria-hidden="true" style="--icon: url('${iconUrl('ic_AI.svg')}')"></span>
        <textarea
          class="ai-prompt__textarea"
          rows="1"
          placeholder="What AI workloads are you building today?"
          aria-label="AI prompt input"
        ></textarea>
        <button class="send-btn" type="button" aria-label="Send prompt">
          <img src="${iconUrl('ic_arrow_right.svg')}" alt="" aria-hidden="true" class="send-icon" />
        </button>
      </div>
      <div class="ai-prompt__bottom">
        <span class="quick-action-chip">Solve problems
          <svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
        </span>
        <span class="prompt-tools" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="M12 8v8M8 12h8" /></svg>
          <svg viewBox="0 0 24 24"><path d="M16.5 8.5v7a4.5 4.5 0 0 1-9 0V6.5a3 3 0 0 1 6 0v8.2a1.5 1.5 0 0 1-3 0V8.5" /></svg>
          <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
        </span>
        <button class="size-toggle" type="button" aria-label="Toggle prompt size" title="Toggle size">
          <img src="${iconUrl('ic_collapse.svg')}" alt="" aria-hidden="true" class="size-toggle-icon" />
        </button>
      </div>
    `;

    this.textarea = this.el.querySelector('.ai-prompt__textarea') as HTMLTextAreaElement;
    this.sizeToggle = this.el.querySelector('.size-toggle') as HTMLButtonElement;
    this.sizeToggleIcon = this.el.querySelector('.size-toggle-icon') as HTMLImageElement;
    this.sendBtn = this.el.querySelector('.send-btn') as HTMLButtonElement;

    // Focus outline.
    // Focus: outline on the box + the viewport glow beneath it.
    this.glow = document.createElement('div');
    this.glow.className = 'ai-prompt-glow';
    this.glow.setAttribute('aria-hidden', 'true');
    this.textarea.addEventListener('focus', () => {
      this.el.classList.add('is-focused');
      this.glow.classList.add('is-visible');
    });
    this.textarea.addEventListener('blur', () => {
      this.el.classList.remove('is-focused');
      this.glow.classList.remove('is-visible');
    });

    // Submit on Enter (without Shift).
    this.textarea.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.submit();
      }
    });

    this.sendBtn.addEventListener('click', () => this.submit());
    this.sizeToggle.addEventListener('click', () => this.toggleSize());
  }

  mount(parent: HTMLElement = document.body): void {
    parent.appendChild(this.glow);
    parent.appendChild(this.el);
    this.publishStackHeight();
    // Lock initial huge height via GSAP inline style (overrides rows attr).
    gsap.set(this.textarea, { height: this.HEIGHTS.huge });
    // Collapse huge → large the first time the hero section scrolls past 70% of viewport.
    // With the intro above the hero, collapse as soon as the user starts
    // reading it, so the box never covers the statements.
    const intro = document.querySelector('#intro');
    ScrollTrigger.create({
      trigger: intro ?? '#moment-1',
      start: intro ? () => `top -${Math.round(window.innerHeight * 0.35)}px` : 'bottom 70%',
      once: true,
      onEnter: () => {
        if (this.sizeState === 'huge') this.transitionTo('large');
      },
    });
  }

  /**
   * Publish --prompt-stack on :root: the distance from the viewport bottom to
   * the prompt's top edge. The footer and the AI chat thread pad by it so
   * content can always scroll clear of the sticky prompt. Kept live with a
   * ResizeObserver (the prompt height animates between size states).
   */
  private publishStackHeight(): void {
    const update = (): void => {
      const r = this.el.getBoundingClientRect();
      const root = document.documentElement.style;
      root.setProperty('--prompt-stack', `${Math.ceil(window.innerHeight - r.top)}px`);
      // Centre of the box, for the focus glow's radial gradient.
      root.setProperty('--prompt-cx', `${Math.round(r.left + r.width / 2)}px`);
      root.setProperty('--prompt-cy', `${Math.round(r.top + r.height / 2)}px`);
    };
    new ResizeObserver(update).observe(this.el);
    window.addEventListener('resize', update);
    update();
  }

  /**
   * Step down from the first-view "huge" state (no-op otherwise). Called when
   * any modal opens so the prompt doesn't cover modal content; like the scroll
   * trigger, it never returns to huge.
   */
  leaveHuge(): void {
    if (this.sizeState === 'huge') this.transitionTo('large');
  }

  /** Swap the placeholder (e.g. while the AI chat modal is open). */
  setPlaceholder(text: string): void {
    this.textarea.placeholder = text;
  }

  /** Bounding rect of the prompt box — used by the chat modal to expand from. */
  getRect(): DOMRect {
    return this.el.getBoundingClientRect();
  }

  private submit(): void {
    const text = this.textarea.value.trim();
    if (!text) return;
    this.textarea.value = '';
    this.onSubmit(text);
  }

  private toggleSize(): void {
    // huge → large | large → small | small → large
    const next: SizeState =
      this.sizeState === 'huge'
        ? 'large'
        : this.sizeState === 'large'
          ? 'small'
          : 'large';
    this.transitionTo(next);
  }

  private transitionTo(state: SizeState): void {
    const prev = this.sizeState;
    this.sizeState = state;

    this.el.classList.toggle('is-huge', state === 'huge');
    this.el.classList.toggle('is-small', state === 'small');

    // Slightly longer for the dramatic scroll-triggered huge→large collapse.
    const duration = prev === 'huge' && state === 'large' ? 0.5 : 0.25;

    gsap.to(this.textarea, {
      height: this.HEIGHTS[state],
      duration,
      ease: 'power2.inOut',
      overwrite: 'auto',
    });

    this.updateToggleIcon(state);
  }

  private updateToggleIcon(state: SizeState): void {
    // Show expand icon when small (click will expand); collapse icon otherwise.
    this.sizeToggleIcon.src =
      state === 'small' ? iconUrl('ic_expand.svg') : iconUrl('ic_collapse.svg');
  }
}
