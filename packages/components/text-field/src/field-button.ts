import { EventsController } from '@sl-design-system/shared';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property } from 'lit/decorators.js';
import styles from './field-button.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-field-button': FieldButton;
  }
}

export type FieldButtonSize = 'md' | 'lg';

export type FieldButtonShape = 'rect' | 'pill';

/**
 * A button that is part of a text field. Use this component if you want to have an inline action
 * inside a text field. The clear button in a search field for example.
 *
 * This component can be used by other design system components that inherit from `TextField`, but
 * also by users of the design system that slot it in their own `<sl-text-field>`.
 *
 * @slot default - Add an icon to the button
 */
export class FieldButton extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, { keydown: this.#onKeydown });

  /** Determines if the button is disabled. */
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  /**
   * The size of the field button. The size will automatically be set when the component is
   * embedded/slotted inside a text field.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: FieldButtonSize;

  /**
   * The shape of the field button. The shape will automatically be set when the component is
   * embedded/slotted inside a text field.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: FieldButtonShape;

  override connectedCallback(): void {
    super.connectedCallback();

    this.role = 'button';
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    // Leave an `aria-disabled` that was set by the user alone while the button isn't disabled
    if (this.disabled) {
      this.setAttribute('aria-disabled', 'true');
    } else if (changes.get('disabled')) {
      this.removeAttribute('aria-disabled');
    }
  }

  override render(): TemplateResult {
    return html`<slot></slot>`;
  }

  #onKeydown(event: KeyboardEvent): void {
    if (this.disabled) {
      return;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();

      this.click();
    }
  }
}
