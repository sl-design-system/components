import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { FormControlMixin } from '@sl-design-system/form';
import { Icon } from '@sl-design-system/icon';
import { type SelectFill, type SelectShape, type SelectSize } from '@sl-design-system/select';
import { type EventEmitter, EventsController, event } from '@sl-design-system/shared';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlClearEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { ObserveAttributesMixin } from '@sl-design-system/shared/mixins/observe-attributes.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property } from 'lit/decorators.js';
import lightDomStyles from './modern-select-light-dom.css' with { type: 'css' };
import styles from './modern-select.css' with { type: 'css' };
import { OptionMirror } from './option-mirror.js';
import { flattenOptions, getOptionValue, isNativeOption, isSelected } from './option-source.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-modern-select': ModernSelect;
  }
}

let nextUniqueId = 0;

/**
 * A select based on the native, customizable `<select>` element.
 *
 * It has the same API as the current `<sl-select>`, but uses native `<option>`, `<optgroup>` and
 * `<hr>` elements. For compatibility, `<sl-option>` and `<sl-option-group>` are supported as well.
 *
 * The browser provides the picker, its keyboard navigation, typeahead, focus management, form
 * integration and semantics. This component adds the styling, the placeholder, the clear button,
 * the form control API and the alignment of the picker with the selected option.
 *
 * In browsers that don't support `appearance: base-select`, it degrades to a styled button with the
 * dropdown of the operating system. Use `defineSelect()` to get the current `<sl-select>` there.
 *
 * @cssprop --sl-popover-max-block-size - The maximum height of the picker
 * @slot default - Place for `<option>`, `<optgroup>` and `<hr>` elements
 */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class ModernSelect<T = any> extends ObserveAttributesMixin(
  FormControlMixin(ScopedElementsMixin(ElementInternalsMixin(LitElement))),
  ['aria-describedby', 'aria-label', 'aria-labelledby']
) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Detects when options are added or removed. */
  #childObserver = new MutationObserver(() => this.#syncOptions());

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    change: this.#onChange,
    focusin: this.#onFocusin,
    focusout: this.#onFocusout,
    keydown: this.#onKeydown,
    // When the options are passed on via a slot of the parent component
    slotchange: this.#syncOptions
  });

  /** The value to go back to when the form is reset. */
  #initialValue?: T;

  /** The scrollable container for the options inside the picker. */
  #list = document.createElement('div');

  /**
   * There is no event for the picker being opened. The list only has a size when it is visible
   * though, and the observer tells us so before the picker is painted for the first time.
   */
  #listObserver = new ResizeObserver(() => this.#onListResize());

  /** Whether the list was visible the last time its size changed. */
  #listVisible = false;

  #mirror = new OptionMirror();

  /** Stands for "no selection", since a native select always has a selected option. */
  #placeholderOption = document.createElement('option');

  #root?: Document | ShadowRoot;

  /** Detects when the options themselves change. */
  #sourceObserver = new MutationObserver(() => this.#syncOptions());

  /** The value the native select currently reflects. */
  #syncedValue?: T;

  /** The value during the last validation. */
  #validatedValue?: T;

  /** @internal Emits when the focus leaves the component. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /** @internal Emits when the value changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<T | undefined>>;

  /** Will display a clear button when an option is selected. */
  @property({ type: Boolean, reflect: true }) clearable?: boolean;

  /** @internal Emits when the value is cleared. */
  @event({ name: 'sl-clear' }) clearEvent!: EventEmitter<SlClearEvent>;

  /** Whether the select is disabled; when set no interaction is possible. */
  @property({ type: Boolean, reflect: true }) override disabled?: boolean;

  /**
   * The fill of the select.
   *
   * @default 'outline'
   */
  @property({ reflect: true }) fill?: SelectFill;

  /** @internal Emits when the component gains focus. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  /** @internal A flattened array of all options (even grouped ones). */
  get options(): HTMLElement[] {
    return flattenOptions(this.#sources);
  }

  /** The placeholder text to show when no option is chosen. */
  @property() placeholder?: string;

  /** Whether the select is a required field. */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /** The native select in the light DOM. */
  select!: HTMLSelectElement;

  /** @internal The selected option. */
  get selectedOption(): HTMLElement | undefined {
    return this.#mirror.getSource(this.select?.selectedOptions[0]);
  }

  /**
   * The shape of the select.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: SelectShape;

  /** When set will cause the control to show it is valid after reportValidity is called. */
  @property({ type: Boolean, attribute: 'show-valid' }) override showValid?: boolean;

  /**
   * The size of the select.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: SelectSize;

  /** The value for the select, to be used in forms. */
  @property() override value?: T;

  override connectedCallback(): void {
    super.connectedCallback();

    if (!this.select) {
      this.#createSelect();
    }

    this.#syncOptions();

    this.setFormControlElement(this.select);
    this.setAttributesTarget(this.select);

    this.#childObserver.observe(this, { childList: true });
    this.#listObserver.observe(this.#list);

    this.#root = this.getRootNode() as Document | ShadowRoot;
    this.#root.addEventListener('reset', this.#onReset);

    // `::slotted()` can't reach the options, so those styles have to be in the scope of the host
    if (!this.#root.adoptedStyleSheets?.includes(lightDomStyles)) {
      this.#root.adoptedStyleSheets?.push(lightDomStyles);
    }
  }

  override disconnectedCallback(): void {
    this.#childObserver.disconnect();
    this.#listObserver.disconnect();
    this.#sourceObserver.disconnect();
    this.#root?.removeEventListener('reset', this.#onReset);

    super.disconnectedCallback();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.#initialValue = this.value;
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('disabled')) {
      this.select.disabled = !!this.disabled;
    }

    if (changes.has('placeholder')) {
      this.#placeholderOption.textContent = this.placeholder ?? '';

      if (this.#placeholderOption.selected) {
        this.#refreshSelectedContent();
      }
    }

    if (changes.has('required')) {
      this.select.required = !!this.required;
    }

    if (changes.has('value')) {
      this.#syncValue();
    }

    if (changes.has('clearable') || changes.has('disabled') || changes.has('value')) {
      if (this.clearable && !this.disabled && this.selectedOption) {
        this.select.setAttribute('aria-keyshortcuts', 'Delete Backspace');
      } else {
        this.select.removeAttribute('aria-keyshortcuts');
      }
    }

    if (!this.hasUpdated || changes.has('required') || this.value !== this.#validatedValue) {
      this.#validate();
    }
  }

  override render(): TemplateResult {
    const showClearButton = !this.disabled && this.clearable && this.selectedOption;

    return html`
      <div aria-hidden="true" class="sizer">
        ${this.#getLabels().map(label => html`<span>${label}</span>`)}
        <span class="placeholder">${this.placeholder}</span>
      </div>
      <slot name="select"></slot>
      ${
        showClearButton
          ? html`
              <button
                @click=${this.#onClearClick}
                aria-label=${msg('Clear selection', { id: 'sl.select.clearSelection' })}>
                <sl-icon name="circle-xmark"></sl-icon>
                <sl-icon name="circle-xmark-solid"></sl-icon>
              </button>
            `
          : nothing
      }
      <sl-icon class="chevron" name="chevron-down"></sl-icon>
    `;
  }

  override focus(options?: FocusOptions): void {
    this.select?.focus(options);
  }

  override getLocalizedValidationMessage(): string {
    if (this.validity.valueMissing && !this.validity.customError) {
      return msg('Please choose an option from the list.', {
        id: 'sl.select.validation.valueMissing'
      });
    }

    return super.getLocalizedValidationMessage();
  }

  #onChange(event: Event): void {
    if (event.target !== this.select) {
      return;
    }

    const option = this.selectedOption;

    this.#changeValue(option ? (getOptionValue(option) as T) : undefined);
  }

  #onClear(): void {
    this.#placeholderOption.selected = true;
    this.#changeValue(undefined);
    this.clearEvent.emit();
  }

  #onClearClick(): void {
    this.#onClear();
    this.select.focus();
  }

  #onFocusin(event: FocusEvent): void {
    this.#updateOpen();

    if (!this.#containsTarget(event.relatedTarget)) {
      this.focusEvent.emit();
    }
  }

  #onFocusout(event: FocusEvent): void {
    this.#updateOpen();

    if (!this.#containsTarget(event.relatedTarget)) {
      this.blurEvent.emit();
      this.updateState({ touched: true });
    }
  }

  #onKeydown(event: KeyboardEvent): void {
    if (
      event.target === this.select &&
      this.clearable &&
      this.selectedOption &&
      ['Backspace', 'Delete'].includes(event.key)
    ) {
      event.preventDefault();

      this.#onClear();
    }
  }

  #onListResize(): void {
    const wasVisible = this.#listVisible;

    this.#listVisible = this.#list.offsetHeight > 0;

    if (this.#listVisible) {
      this.#alignPicker(!wasVisible);
    }
  }

  #onReset = (event: Event): void => {
    if (event.target !== this.form) {
      return;
    }

    // The form resets its controls after the event, and only if it has not been prevented
    queueMicrotask(() => {
      if (!event.defaultPrevented) {
        this.value = this.#initialValue;
        this.#syncValue();
        this.changeEvent.emit(this.value);
      }
    });
  };

  /**
   * Provides the CSS with what it needs to position the picker such that the selected option is on
   * top of the button. Only the browser knows the size and position of the options; everything
   * else, including what to do at the edges of the viewport, is up to the CSS.
   */
  #alignPicker(center: boolean): void {
    const selected = this.select.selectedOptions[0],
      option = selected?.offsetHeight
        ? selected
        : Array.from(this.select.options).find(o => o.offsetHeight && !o.disabled);

    // Use the offset properties, since these ignore the scale transition of the picker
    const middle = option ? option.offsetTop + option.offsetHeight / 2 : 0;

    if (center) {
      this.#list.scrollTop = middle - this.#list.clientHeight / 2;
      this.#updateCheckmark();
    }

    const { style } = this.select;
    style.setProperty('--_option-middle', `${middle - this.#list.scrollTop}px`);
    style.setProperty('--_picker-block-size', `${this.#list.offsetHeight}px`);
    style.setProperty('--_picker-inline-size', `${this.#list.offsetWidth}px`);
  }

  #changeValue(value?: T): void {
    this.value = value;
    this.changeEvent.emit(value);
    this.updateState({ dirty: true });
    this.#validate();
  }

  #containsTarget(target: EventTarget | null): boolean {
    return target instanceof Node && (this.contains(target) || this.renderRoot.contains(target));
  }

  #createSelect(): void {
    this.select = document.createElement('select');
    this.select.className = 'sl-select';
    this.select.id = `sl-modern-select-${nextUniqueId++}`;
    this.select.slot = 'select';

    // The browser only considers this a placeholder when it is a child of the select
    this.#placeholderOption.className = 'sl-select-placeholder';
    this.#placeholderOption.hidden = true;
    this.#placeholderOption.value = '';
    this.select.append(this.#placeholderOption);

    // Browsers without a customizable select only support options and groups as children
    if (CSS.supports('appearance', 'base-select')) {
      const button = document.createElement('button');
      button.append(document.createElement('selectedcontent'));

      this.#list.className = 'sl-select-list';
      this.select.prepend(button);
      this.select.append(this.#list);
    }

    this.prepend(this.select);
  }

  #findOption(value?: T): HTMLElement | undefined {
    if (value === undefined || value === null) {
      return undefined;
    }

    return (
      this.options.find(option => getOptionValue(option) === value) ??
      // The value of a native option is always a string
      this.options.find(option => isNativeOption(option) && option.value === String(value))
    );
  }

  /** The labels of the options, used to make the button as wide as the widest option. */
  #getLabels(): string[] {
    const options = this.options;

    // The size can't be determined when the options contain HTML
    return options.some(option => option.children.length)
      ? []
      : options.map(option => option.textContent?.trim() ?? '');
  }

  /**
   * The browser does not update `<selectedcontent>` when the contents of an option changes, only
   * when another option is selected or when the element is inserted.
   */
  #refreshSelectedContent(): void {
    const selectedContent = this.select.querySelector(':scope > button > selectedcontent');

    selectedContent?.replaceWith(document.createElement('selectedcontent'));
  }

  get #sources(): Element[] {
    return Array.from(this.children)
      .filter(element => !element.slot)
      .flatMap(element =>
        element instanceof HTMLSlotElement ? element.assignedElements({ flatten: true }) : element
      );
  }

  #syncOptions(): void {
    const selected = this.selectedOption,
      sources = this.#sources;

    if (this.#list.parentElement) {
      this.#mirror.sync(sources, this.#list);
    } else {
      this.#mirror.sync(sources, this.select, [this.#placeholderOption]);
    }

    this.#sourceObserver.disconnect();
    for (const source of sources) {
      this.#sourceObserver.observe(source, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true
      });
    }

    if (this.value === undefined || this.value === null) {
      const preselected = this.options.find(isSelected);

      // Don't undo it when the user has cleared the value
      if (preselected && !this.dirty) {
        this.value = getOptionValue(preselected) as T;
        this.#initialValue ??= this.value;
      }
    } else if (
      selected &&
      this.value === this.#syncedValue &&
      !this.#findOption(this.value) &&
      this.options.includes(selected)
    ) {
      // The value of the selected option has changed
      this.value = getOptionValue(selected) as T;
    }

    this.#syncValue();
    this.#refreshSelectedContent();

    // The options determine the size and the clear button
    this.requestUpdate();
  }

  /** Selects the option that has the current value. */
  #syncValue(): void {
    const option = this.#mirror.getMirror(this.#findOption(this.value));

    (option ?? this.#placeholderOption).selected = true;
    this.#syncedValue = this.value;
  }

  /** Uses the icon from the theme for the checkmark, which is a pseudo element. */
  #updateCheckmark(): void {
    const svg = window.SLDS.icons['check']?.svg;

    if (svg) {
      this.select.style.setProperty(
        '--_checkmark',
        `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
      );
    }
  }

  #updateOpen(): void {
    if (this.select.matches(':open')) {
      this.elementInternals.states.add('open');
    } else {
      this.elementInternals.states.delete('open');
    }
  }

  #validate(): void {
    this.#validatedValue = this.value;
    this.updateValidity();
  }
}
