import { localized, msg } from '@lit/localize';
import { RovingTabindexController } from '@sl-design-system/shared';
import { type SlToggleEvent } from '@sl-design-system/shared/events.js';
import { ToggleButton } from '@sl-design-system/toggle-button';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property } from 'lit/decorators.js';
import styles from './toggle-group.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-toggle-group': ToggleGroup;
  }
}

export type ToggleGroupFill = 'outline' | 'solid';
export type ToggleGroupShape = 'pill' | 'rect';
export type ToggleGroupSize = 'sm' | 'md' | 'lg';

/**
 * A component for visually grouping toggle buttons together. By default, this component ensures
 * that only one button in the group is active at a time. This behavior can be disabled by setting
 * the `multiple` property.
 *
 * @slot default - The default slot for toggle buttons.
 * For toggle group there is a possibility to use toggle buttons with text only.
 */
@localized()
export class ToggleGroup extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  get #buttons(): ToggleButton[] {
    return (
      this.renderRoot
        .querySelector('slot')
        ?.assignedElements({ flatten: true })
        .filter(element => element instanceof ToggleButton) ?? []
    );
  }

  /** Manage keyboard navigation between buttons. */
  #rovingTabindexController = new RovingTabindexController<ToggleButton>(this, {
    focusInIndex: (elements: ToggleButton[]) => elements.findIndex(el => !el.disabled),
    direction: 'horizontal',
    elements: () => this.#buttons || [],
    isFocusableElement: (el: ToggleButton) => !el.disabled
  });

  /** @internal */
  readonly internals = this.attachInternals();

  /**
   * If set, will disable all buttons in the group.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  /**
   * If set, the toggle buttons are rendered with spacing between them.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) chips?: boolean;

  /**
   * By default, only a single toggle button inside the group can be active. This means that the
   * group will automatically deactivate the other buttons when one is toggled.
   *
   * When set to true multiple buttons can be active at the same time. In this case the group does
   * nothing when a button is toggled. Use this mode if you want to handle the toggling of buttons
   * yourself.
   *
   * @default false
   */
  @property({ type: Boolean }) multiple?: boolean;

  /**
   * Determines the size of all buttons in the group.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: ToggleGroupSize;

  /**
   * The shape of the group.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: ToggleGroupShape;

  /**
   * The fill of the group.
   *
   * @default 'solid'
   */
  @property({ reflect: true }) fill?: ToggleGroupFill;

  /**
   * Whether the group is displayed on a dark or colored background. This also applies to all
   * buttons in the group.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) inverted?: boolean;

  override connectedCallback(): void {
    super.connectedCallback();

    this.internals.role = 'group';
    this.#updateAriaDescription();
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (
      changes.has('disabled') ||
      changes.has('fill') ||
      changes.has('inverted') ||
      changes.has('size')
    ) {
      this.#updateButtonProperties();
    }

    this.#updateAriaDescription();
  }

  override render(): TemplateResult {
    return html`<slot @sl-toggle=${this.#onToggle} @slotchange=${this.#onSlotChange}></slot>`;
  }

  #onSlotChange(): void {
    this.#rovingTabindexController.clearElementCache();
    this.#updateButtonProperties();
  }

  #onToggle(event: SlToggleEvent): void {
    if (!this.multiple && event.detail) {
      this.#buttons
        .filter(button => button !== event.target)
        .forEach(button => (button.pressed = false));
    }
  }

  #updateButtonProperties(): void {
    this.#buttons.forEach(button => {
      if (typeof this.disabled === 'boolean') {
        button.disabled = this.disabled;
      }

      button.fill = this.fill;

      if (typeof this.inverted === 'boolean') {
        button.inverted = this.inverted;
      }

      if (this.size) {
        button.size = this.size;
      }
    });
  }

  #updateAriaDescription(): void {
    this.internals.ariaDescription = this.multiple
      ? msg('Select one or more', { id: 'sl.toggleGroup.selectOneOrMore' })
      : msg('Select one', { id: 'sl.toggleGroup.selectOne' });
  }
}
