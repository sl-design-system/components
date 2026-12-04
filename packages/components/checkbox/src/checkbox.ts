import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { FormControlMixin } from '@sl-design-system/form';
import { type Infotip } from '@sl-design-system/infotip';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { getSlottedText } from '@sl-design-system/shared/slot.js';
import { Tooltip } from '@sl-design-system/tooltip';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing,
  svg
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './checkbox.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-checkbox': Checkbox;
  }
}

export type CheckboxSize = 'sm' | 'md' | 'lg';

/**
 * A checkbox with 3 states; unchecked, checked and intermediate.
 *
 * The checkbox is a form associated custom element: it is the form control itself, rather than
 * wrapping an `<input>`. All state is exposed through `ElementInternals`, so there is no light DOM
 * `<input>` or `<label>` to keep in sync.
 *
 * @csspart wrapper - The wrapper around the box, label and description.
 * @csspart outer - The outer container of the checkbox.
 * @csspart inner - The inner container of the checkbox.
 * @csspart content - The container for the label and description.
 * @csspart label - The label of the checkbox.
 * @csspart description - The description of the checkbox.
 * @csspart tooltip - The tooltip element shown when tooltip property is set.
 *
 * @slot default - Text label of the checkbox. Technically there are no limits what can be put here; text, images, icons etc.
 * @slot description - Description text shown below the label.
 * @slot infotip - The slot for the infotip element
 *
 * @cssstate checked - Set when the checkbox is checked.
 * @cssstate has-description - Set when the checkbox has a description.
 * @cssstate no-label - Set when there is no text in the default slot.
 */
@localized()
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class Checkbox<T = any> extends FormControlMixin(
  ScopedElementsMixin(ElementInternalsMixin(LitElement))
) {
  /** @internal */
  static formAssociated = true;

  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-tooltip': Tooltip
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Controller for managing event listeners. */
  #eventController = new AbortController();

  /** The checked state to restore when the form is reset. */
  #initialChecked = false;

  /**
   * The tabindex the author set on the host, if any. A checkbox that is not a tab stop of its own
   * (an sl-tree-node row, for example) can opt out with `tabindex="-1"`.
   */
  #authorTabIndex?: number;

  /**
   * Whether the author's tabindex has been read yet. Only the very first connect counts: by the
   * time a checkbox is re-connected, a focusgroup may have written its own tabindex to the host,
   * and mistaking that for author intent would pin the checkbox out of the tab order for good.
   */
  #authorTabIndexRead = false;

  /** @internal Emits when the component loses focus. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /** @internal Emits when the checked state changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<T | null>>;

  /** @internal Emits when the component receives focus. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  /**
   * Whether the checkbox is checked.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) @cssState() checked?: boolean;

  /** A description of the checkbox that will be rendered below the label. */
  @property() description?: string;

  /**
   * Whether the checkbox is disabled; when set no interaction is possible.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) override disabled?: boolean;

  /** @internal Whether the checkbox has a description, either slotted or set via the property. */
  @state() @cssState() hasDescription?: boolean;

  /** @internal Whether there is text in the default slot. */
  @state() @cssState('no-label', { invert: true }) hasLabel?: boolean;

  /**
   * Whether the checkbox has the indeterminate state.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) indeterminate?: boolean;

  /** @internal The infotip instance when one is slotted. */
  @state() infotip?: Infotip;

  /**
   * Whether the checkbox is required.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /**
   * When set will cause the control to show it is valid after reportValidity is called.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'show-valid' }) override showValid?: boolean;

  /**
   * The size of the checkbox.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: CheckboxSize;

  /** The text that will be shown in a tooltip. */
  @property() tooltip?: string;

  /**
   * The value of the checkbox when the checkbox is checked. See the formValue property for easy
   * access.
   */
  @property() override value?: T;

  override get formValue(): T | null {
    return this.checked ? ((this.value ?? true) as T) : null;
  }

  override set formValue(value: T | null) {
    this.checked = value === this.value || (this.value === undefined && value === true);
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.elementInternals.role = 'checkbox';
    this.setFormControlElement(this);

    // Read this before the first `#updateTabIndex()` call overwrites the attribute.
    if (!this.#authorTabIndexRead) {
      this.#authorTabIndexRead = true;

      if (this.hasAttribute('tabindex')) {
        this.#authorTabIndex = this.tabIndex;
      }
    }

    this.#updateTabIndex();

    if (this.#eventController.signal.aborted) {
      this.#eventController = new AbortController();
    }

    const { signal } = this.#eventController;

    this.addEventListener('click', this.#onClick, { signal });
    this.addEventListener('focusin', this.#onFocusin, { signal });
    this.addEventListener('focusout', this.#onFocusout, { signal });
    this.addEventListener('keydown', this.#onKeydown, { signal });
  }

  override disconnectedCallback(): void {
    this.#eventController.abort();

    super.disconnectedCallback();
  }

  formAssociatedCallback(): void {
    this.#initialChecked = this.hasAttribute('checked');
  }

  formResetCallback(): void {
    this.checked = this.#initialChecked;
    this.indeterminate = false;

    this.changeEvent.emit(this.formValue);
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    // The slots do not exist yet during the first render, so derive these from the light DOM;
    // `slotchange` triggers another update when the content changes later on.
    this.hasDescription = !!this.#descriptionText();
    this.hasLabel = !!this.#labelText();

    // Not guarded by `changes`: role=checkbox requires aria-checked, so it must also be set for a
    // checkbox that is never toggled.
    this.elementInternals.ariaChecked = this.indeterminate
      ? 'mixed'
      : this.checked
        ? 'true'
        : 'false';

    if (changes.has('disabled')) {
      this.elementInternals.ariaDisabled = this.disabled ? 'true' : null;
      this.#updateTabIndex();
    }

    if (changes.has('required')) {
      this.elementInternals.ariaRequired = this.required ? 'true' : 'false';
    }

    const props: Array<keyof Checkbox> = ['checked', 'disabled', 'required', 'value'];
    if (props.some(prop => changes.has(prop))) {
      this.#updateValueAndValidity();
    }
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.#updateValueAndValidity();

    // A parent sl-form-field associates its `<label>` after we render, so pick the labels up once
    // the surrounding DOM has settled.
    requestAnimationFrame(() => this.#updateAria());
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    this.#updateAria();
  }

  override render(): TemplateResult {
    return html`
      <div id="wrapper" part="wrapper">
        <div part="outer">
          <div part="inner">
            <svg
              aria-hidden="true"
              class=${classMap({ checked: !!this.checked, indeterminate: !!this.indeterminate })}
              part="svg"
              version="1.1"
              viewBox="0 0 24 24">
              ${
                this.indeterminate
                  ? svg`<path d="M4.1,12 9,12 20.3,12"></path>`
                  : svg`<path d="M4.1,12.7 9,17.6 20.3,6.3"></path>`
              }
            </svg>
          </div>
        </div>
        <div part="content">
          <span id="label" part="label">
            <slot @slotchange=${this.#onLabelSlotChange}></slot>
          </span>
          <span id="description" part="description">
            <slot name="description" @slotchange=${this.#onDescriptionSlotChange}
              >${this.description}</slot
            >
          </span>
        </div>
      </div>
      <slot
        name="infotip"
        focusgroup=${ifDefined(this.disabled ? 'none' : undefined)}
        @slotchange=${this.#onInfotipSlotChange}></slot>
      ${
        this.tooltip
          ? html`
              <sl-tooltip
                for="wrapper"
                id="tooltip"
                part="tooltip"
                style="position-area: right; position-try-fallbacks: flip-inline, top"
                type="description">
                ${this.tooltip}
              </sl-tooltip>
            `
          : nothing
      }
    `;
  }

  /**
   * Toggles the checked state, as if the user activated the checkbox: this clears the indeterminate
   * state, emits an `sl-change` event, marks the control dirty and updates its validity. Pass
   * `force` to set a specific state. Does nothing when the checkbox already is in the requested
   * state. Unlike clicking, it does not check whether the checkbox is disabled.
   *
   * @param force - Optional boolean to force a specific state.
   */
  toggle(force?: boolean): void {
    const checked = force ?? !this.checked;

    if (checked === !!this.checked && !this.indeterminate) {
      return;
    }

    // Changing `checked` schedules an update, and `willUpdate` syncs the form value and validity;
    // doing that here as well would emit `sl-validate` twice per toggle.
    this.checked = checked;
    this.indeterminate = false;

    this.changeEvent.emit(this.formValue);
    this.updateState({ dirty: true });
  }

  override getLocalizedValidationMessage(): string {
    if (!this.validity.customError && this.validity.valueMissing) {
      return msg('Please check this box.', { id: 'sl.checkbox.validation.valueMissing' });
    }

    return super.getLocalizedValidationMessage();
  }

  #onClick = (event: Event): void => {
    if (this.disabled || (this.infotip && event.composedPath().includes(this.infotip))) {
      return;
    }

    event.stopPropagation();

    this.toggle();
  };

  #onDescriptionSlotChange = (): void => {
    // Trigger an update; willUpdate() derives the state and #updateAria() the description.
    this.requestUpdate();
  };

  #onFocusin = (event: FocusEvent): void => {
    const relatedTarget = event.relatedTarget as Node | null;

    if (relatedTarget && this.contains(relatedTarget)) {
      return;
    }

    this.focusEvent.emit();

    // The tooltip is anchored to the wrapper in the shadow DOM, which never receives focus itself
    // since the host is the focusable element. Show it for keyboard users here instead.
    const tooltip = this.#tooltipElement();
    if (tooltip && this.matches(':focus-visible') && !tooltip.matches(':popover-open')) {
      tooltip.showPopover();
    }
  };

  #onFocusout = (event: FocusEvent): void => {
    const relatedTarget = event.relatedTarget as Node | null;

    if (relatedTarget && this.contains(relatedTarget)) {
      return;
    }

    const tooltip = this.#tooltipElement();
    if (tooltip?.matches(':popover-open')) {
      tooltip.hidePopover();
    }

    // Inside a group, the group emits sl-blur for the group as a whole.
    this.blurEvent.emit(undefined, { bubbles: !this.closest('sl-checkbox-group') });
    this.updateState({ touched: true });
  };

  #onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled || !['Enter', ' '].includes(event.key)) {
      return;
    }

    // Leave key presses inside the infotip (opening its bubble, for example) alone.
    if (this.infotip && event.composedPath().includes(this.infotip)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    this.toggle();
  };

  #onLabelSlotChange = (event: Event): void => {
    // Trigger an update; willUpdate() derives the state and #updateAria() the accessible name.
    this.requestUpdate();

    if (this.infotip && !this.infotip.describes) {
      this.infotip.describes = getSlottedText(event.target);
    }
  };

  #onInfotipSlotChange = (event: Event & { target: HTMLSlotElement }): void => {
    this.infotip = event.target
      .assignedElements({ flatten: true })
      .find((el): el is Infotip => el.tagName === 'SL-INFOTIP');

    if (this.infotip) {
      this.infotip.setAttribute('size', 'sm');

      if (!this.infotip.describes) {
        this.infotip.describes = this.#labelText();
      }
    }
  };

  /**
   * Returns the text of the nodes in the default slot. Forwarded `<slot>` elements (when the
   * checkbox is used inside another component's shadow DOM, like `sl-tree-node`) are resolved to
   * the nodes they project.
   */
  #labelText(): string {
    return Array.from(this.childNodes)
      .flatMap(node => {
        if (node instanceof HTMLSlotElement && !node.name) {
          return node.assignedNodes({ flatten: true });
        } else if (
          node.nodeType === Node.TEXT_NODE ||
          (node instanceof Element && !node.hasAttribute('slot'))
        ) {
          return [node];
        } else {
          return [];
        }
      })
      .map(node => node.textContent?.trim() ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Returns the text of the description: slotted descriptions take precedence over the
   * `description` property, which is only the fallback content of the slot.
   */
  #descriptionText(): string {
    const slotted = Array.from(this.children).filter(el => el.slot === 'description');

    return (
      (slotted.length ? slotted.map(el => el.textContent ?? '').join(' ') : this.description)
        ?.replace(/\s+/g, ' ')
        .trim() ?? ''
    );
  }

  #tooltipElement(): Tooltip | null {
    return this.renderRoot?.querySelector<Tooltip>('[part="tooltip"]') ?? null;
  }

  /**
   * Sets the accessible name and description through the element internals.
   *
   * The name points at the associated `<label>` elements (from an sl-form-field, for example)
   * followed by the checkbox's own label. Referencing the shadow DOM `[part="label"]` resolves to
   * the slotted text, so the name stays in sync without copying it. When the checkbox has no name
   * at all, the tooltip labels it; otherwise the tooltip describes it, after the description.
   *
   * These are _default_ semantics: an `aria-label`, `aria-labelledby` or `aria-describedby` on the
   * host takes precedence over them.
   */
  #updateAria(): void {
    const label = this.renderRoot?.querySelector<HTMLElement>('[part="label"]'),
      description = this.renderRoot?.querySelector<HTMLElement>('[part="description"]'),
      tooltip = this.#tooltipElement(),
      labels = Array.from(this.elementInternals.labels ?? []) as HTMLElement[];

    const hasName =
      !!this.hasLabel ||
      labels.length > 0 ||
      !!this.getAttribute('aria-label') ||
      !!this.getAttribute('aria-labelledby');

    const labelledBy = [...labels, this.hasLabel && label, !hasName && tooltip].filter(
        (el): el is HTMLElement => !!el
      ),
      describedBy = [this.hasDescription && description, hasName && tooltip].filter(
        (el): el is HTMLElement => !!el
      );

    this.elementInternals.ariaLabelledByElements = labelledBy;
    this.elementInternals.ariaDescribedByElements = describedBy;
  }

  #updateTabIndex(): void {
    // A disabled checkbox is never focusable; otherwise the author's tabindex wins.
    this.tabIndex = this.disabled ? -1 : (this.#authorTabIndex ?? 0);
  }

  #updateValueAndValidity(): void {
    this.elementInternals.setFormValue(this.nativeFormValue);
    this.elementInternals.setValidity(
      { valueMissing: !!this.required && !this.checked },
      msg('Please check this box.', { id: 'sl.checkbox.validation.valueMissing' })
    );

    this.updateValidity();
  }
}
