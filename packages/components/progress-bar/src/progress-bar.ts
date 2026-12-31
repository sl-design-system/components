import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { ForwardAriaMixin } from '@sl-design-system/shared/mixins/forward-aria.js';
import {
  type CSSResultGroup,
  LitElement,
  PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import styles from './progress-bar.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-progress-bar': ProgressBar;
  }
}

export type ProgressVariant = 'success' | 'warning' | 'error';
export type ProgressColor = 'blue' | 'green' | 'orange' | 'purple' | 'red' | 'teal' | 'yellow';

/**
 * Progress bar component that can be used to communicate process status.
 *
 * ```html
 * <sl-progress-bar label="Downloading file">
 *   <span>40% of 100%</span>
 * </sl-progress-bar>
 * ```
 *
 * Set `segmented` to show the progress over a number of items, with a segment for each of them:
 *
 * ```html
 * <sl-progress-bar label="Assignments" max="8" segmented value="3">
 *   3 of 8 completed
 * </sl-progress-bar>
 * ```
 *
 * @csspart label - The label and, if there is a variant, its icon.
 * @csspart helper - The container for the helper text.
 * @csspart track - The full length of the progress bar.
 * @csspart indicator - The part of the track that is filled.
 * @slot default - A place for helper text like e.g. `20% of 100%`.
 */
@localized()
export class ProgressBar extends ForwardAriaMixin(ScopedElementsMixin(LitElement)) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Whether the progress bar has the indeterminate state. */
  @property({ type: Boolean, reflect: true }) indeterminate = false;

  /** Label describing the value of the progress bar. */
  @property() label?: string;

  /** The value at which the progress is complete. Must be greater than 0. */
  @property({ type: Number }) max = 100;

  /**
   * Shows a segment for each unit of `max`, which should be a whole number. Use this for the
   * progress over a number of items, such as 3 out of 8 assignments. The bar is not segmented when
   * there is not enough space for the segments, or while it is indeterminate.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) segmented?: boolean;

  /** The variant of the progress bar. */
  @property({ reflect: true }) variant?: ProgressVariant;

  /** The color of the progress bar. */
  @property({ reflect: true }) color?: ProgressColor;

  /** Progress value (from 0 to `max`). */
  @property({ type: Number }) value = 0;

  /** @internal The element that exposes the progress bar semantics to assistive technologies. */
  @query('[part="track"]') track!: HTMLDivElement;

  /** @internal Whether enough time has passed to announce the value again. */
  shouldAnnounce = true;

  /** @internal The name of the icon, depending on the variant. */
  get iconName(): string {
    switch (this.variant) {
      case 'success':
        return 'circle-check-solid';
      case 'warning':
        return 'triangle-exclamation-solid';
      case 'error':
        return 'octagon-xmark-solid';
      default:
        return 'circle-check-solid';
    }
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.setProxyTarget(this.track);
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('value') || changes.has('max')) {
      const { max, value } = this.#getRange(),
        progress = this.segmented ? this.#getLocalizedValue() : `${this.#getPercentage()}%`;

      if (value === max) {
        ariaNotify(`${progress}, ${this.#getLocalizedVariant()}`);
      }
      if (this.shouldAnnounce) {
        ariaNotify(progress, { priority: 'high' });
        this.shouldAnnounce = false;
        setTimeout(() => {
          this.shouldAnnounce = true;
        }, 1500);
      }
    }
  }

  override render(): TemplateResult {
    const { max, value } = this.#getRange(),
      segmented = this.segmented && !this.indeterminate && Number.isInteger(max) && max > 1,
      completed = Math.floor(value),
      partial = value - completed;

    return html`
      <div>
        ${
          this.label
            ? html`
                <div id="label" part="label">
                  ${this.label}
                  ${
                    this.variant
                      ? html`<sl-icon .name=${this.iconName} size="md"></sl-icon>`
                      : nothing
                  }
                </div>
              `
            : nothing
        }
        <div id="helper" part="helper">
          <slot></slot>
          <span id="live" aria-busy=${ifDefined(this.indeterminate)}>
            ${msg('state', { id: 'sl.progressBar.state' })}:
            ${
              this.variant
                ? this.#getLocalizedVariant()
                : msg('active', { id: 'sl.progressBar.active' })
            }
          </span>
          ${
            this.variant && !this.label
              ? html`<sl-icon .name=${this.iconName} size="md"></sl-icon>`
              : nothing
          }
        </div>
      </div>
      <div
        aria-labelledby=${ifDefined(this.label ? 'label' : undefined)}
        aria-describedby="helper"
        class=${classMap({ partial: !!segmented && partial > 0, segmented: !!segmented })}
        part="track"
        role="progressbar"
        aria-valuemin="0"
        aria-valuenow=${ifDefined(!this.indeterminate ? `${value}` : undefined)}
        aria-valuemax=${max}
        aria-valuetext=${ifDefined(
          this.segmented && !this.indeterminate ? this.#getLocalizedValue() : undefined
        )}
        style=${styleMap(segmented ? { '--_completed': `${completed}`, '--_partial': `${partial}`, '--_segments': `${max}` } : {})}>
        <div
          part="indicator"
          style=${styleMap({
            width:
              !segmented && (!this.indeterminate || this.variant) ? `${(value / max) * 100}%` : ''
          })}></div>
      </div>
      <slot name="error"></slot>
    `;
  }

  /** The value for progress over a number of items, where a percentage says less. */
  #getLocalizedValue(): string {
    const { max, value } = this.#getRange();

    return msg(str`${value} of ${max}`, { id: 'sl.progressBar.valueOfMax' });
  }

  #getLocalizedVariant(): string {
    switch (this.variant) {
      case 'success':
        return msg('success', { id: 'sl.progressBar.success' });
      case 'warning':
        return msg('warning', { id: 'sl.progressBar.warning' });
      case 'error':
        return msg('error', { id: 'sl.progressBar.error' });
      default:
        return msg('success', { id: 'sl.progressBar.success' });
    }
  }

  #getPercentage(): number {
    const { max, value } = this.#getRange();

    return max === 100 ? value : Math.round((value / max) * 100);
  }

  /** The `max` and `value` to show: a positive maximum, and a value between 0 and that maximum. */
  #getRange(): { max: number; value: number } {
    const max = this.max > 0 && Number.isFinite(this.max) ? this.max : 100;

    return { max, value: Math.min(Math.max(this.value || 0, 0), max) };
  }
}
