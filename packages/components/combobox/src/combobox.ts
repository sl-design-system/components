import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import {
  FormControlMixin,
  type SlFormControlEvent,
  type SlUpdateStateEvent
} from '@sl-design-system/form';
import { Icon } from '@sl-design-system/icon';
import {
  Listbox,
  type ListboxItem,
  Option,
  OptionGroup,
  OptionGroupHeader
} from '@sl-design-system/listbox';
import {
  EventEmitter,
  EventsController,
  type Path,
  type PathKeys,
  anchor,
  event,
  getStringByPath,
  getValueByPath,
  isPopoverOpen,
  setValueByPath
} from '@sl-design-system/shared';
import { isDevMode } from '@sl-design-system/shared/dev-mode.js';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { ObserveAttributesMixin } from '@sl-design-system/shared/mixins/observe-attributes.js';
import { type SlRemoveEvent, Tag, TagList } from '@sl-design-system/tag';
import { TextField } from '@sl-design-system/text-field';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import styles from './combobox.css' with { type: 'css' };
import { CreateCustomOption } from './create-custom-option.js';
import { CustomOption } from './custom-option.js';
import { GroupedOption } from './grouped-option.js';
import { NoMatch } from './no-match.js';
import { SelectedGroup } from './selected-group.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-combobox': Combobox;
  }
}

// oxlint-disable-next-line typescript/no-explicit-any
export type ComboboxItem<T = any, U = T> = ListboxItem<T, U> & {
  disabled?: boolean;
  element?: Option | OptionGroupHeader;
  current?: boolean;
  custom?: boolean;
  group?: string;
  index?: number;
  option?: T;
  selected?: boolean;
  type: 'option' | 'group';
  value?: U;
  visible: boolean;
};

export type ComboboxSize = 'md' | 'lg';
export type ComboboxShape = 'rect' | 'pill';

let nextUniqueId = 0;

/**
 * Component for selecting one or more options from a list, similar to a native `<select>` element
 * but with the ability to search and filter options.
 *
 * @slot default - The input field
 * @slot options - Contains the listbox with options
 *
 * @cssstate disabled - Set when the control is disabled, by itself or by a fieldset, or has
 *   `aria-disabled="true"`.
 */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class Combobox<T = any, U = T> extends ObserveAttributesMixin(
  FormControlMixin(ScopedElementsMixin(ElementInternalsMixin(LitElement))),
  ['aria-describedby', 'aria-disabled', 'aria-label', 'aria-labelledby']
) {
  /** @internal The default offset of the popover to the input. */
  static offset = 6;

  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-combobox-create-custom-option': CreateCustomOption,
      'sl-combobox-custom-option': CustomOption,
      'sl-combobox-grouped-option': GroupedOption,
      'sl-combobox-no-match': NoMatch,
      'sl-combobox-selected-group': SelectedGroup,
      'sl-icon': Icon,
      'sl-listbox': Listbox,
      'sl-option': Option,
      'sl-option-group-header': OptionGroupHeader,
      'sl-tag': Tag,
      'sl-tag-list': TagList,
      'sl-text-field': TextField
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** @internal The default margin between the popover and the viewport. */
  static viewportMargin = 8;

  /** @internal */
  static formAssociated = true;

  /** Event controller. */
  #events = new EventsController(this, { click: this.#onClick, focusout: this.#onFocusout });

  /** Indicates if the component is rendering for the first time. */
  #isInitialRender = true;

  /** ID of a pending aria-activedescendant update after virtual list scrolling. */
  #pendingActiveDescendantFrame?: number;

  /** Message element for when filtering results did not yield any results. */
  #noMatch?: NoMatch;

  /** Update the width of the popover while open. */
  #observer = new ResizeObserver(entries => {
    if (this.wrapper && isPopoverOpen(this.wrapper)) {
      this.wrapper.style.inlineSize = `${entries[0].contentRect.width}px`;
    }
  });

  /**
   * Flag indicating whether pointerdown event has happened. We need to know this so we know if we
   * need to show the popover when the input receives focus. If pointerdown has happened, we know
   * that the input is being focused as a result of a click, and we will show the popover in the
   * click event handler, not the focus event handler.
   */
  #pointerDown = false;

  /**
   * Flag indicating whether the popover was just closed. We need to know this so we can properly
   * handle button clicks that close the popover. If the popover was just closed, we don't want to
   * show it again when the button click event fires.
   */
  #popoverJustClosed = false;

  /** Flag indicating whether the popover was opened via keyboard navigation. */
  #popoverOpenedViaKeyboard = false;

  /** The group that contains all the selected options when `groupSelected` is set. */
  #selectedGroup?: SelectedGroup;

  /** Flag to indicate when to use lit-virtualizer. */
  #useVirtualList = false;

  /** Will allow custom values not in the listbox when set. */
  @property({ type: Boolean, attribute: 'allow-custom-values' }) allowCustomValues?: boolean;

  /**
   * The behavior of the combobox when it comes to suggesting options based on user input. - 'off':
   * Suggest is off; the input field is read-only. - 'inline': Only suggest options inside the input
   * - 'list': Filter options in the list based on user input - 'both': Use both inline and list
   * suggestions
   *
   * Note: This property is ignored when `select-only` is true, as the input field is read-only in
   * that case.
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-autocomplete
   */
  @property() autocomplete?: 'off' | 'inline' | 'list' | 'both' = 'both';

  /** @internal Emits when the focus leaves the component. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /** @internal Emits when the value changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<U | U[] | undefined>>;

  /** @internal The create custom option element (used when `allowCustomValues` is set). */
  @state() createCustomOption?: ComboboxItem<T, U>;

  /** @internal The currently highlighted option in the listbox. */
  @state() currentItem?: ComboboxItem<T, U>;

  /** When set, will filter the results in the listbox based on user input. */
  @property({ type: Boolean, attribute: 'filter-results' }) filterResults?: boolean;

  /** @internal Emits when the component gains focus. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  /** When set will group all the selected options at the top of the listbox. */
  @property({ type: Boolean, attribute: 'group-selected' }) groupSelected?: boolean;

  /** @internal The input element in the light DOM. */
  input!: HTMLInputElement;

  /** @internal The items rendered dynamically rendered by the listbox. */
  @state() items: Array<ComboboxItem<T, U>> = [];

  /** @internal The listbox containing the options. */
  @state() listbox?: Listbox<ComboboxItem<T, U>>;

  /** Will allow the selection of multiple options if true. */
  @property({ type: Boolean }) multiple?: boolean;

  /** @internal The ID of the label element for this form control. */
  @property({ attribute: 'data-label-id' }) labelId?: string;

  /** The path to use for grouping the options. */
  @property({ attribute: 'option-group-path' }) optionGroupPath?: PathKeys<T>;

  /** The path to use for the disabled state of the option. */
  @property({ attribute: 'option-disabled-path' }) optionDisabledPath?: PathKeys<T>;

  /** The path to use for the label of the option. */
  @property({ attribute: 'option-label-path' }) optionLabelPath?: PathKeys<T>;

  /** The path to use for the selected state of the option. */
  @property({ attribute: 'option-selected-path' }) optionSelectedPath?: PathKeys<T>;

  /** The path to use for the value of the option. */
  @property({ attribute: 'option-value-path' }) optionValuePath?: PathKeys<T>;

  /**
   * There are 2 ways to provide options to the combobox:
   *
   * 1. By using this `options` property to provide an array of options.
   * 2. By rendering a listbox element in the light DOM and populate it with `<sl-option>` elements.
   *
   * This options property is used to provide options for the first method.
   */
  @property({ type: Array }) options?: T[];

  /** Placeholder text in the input. */
  @property() placeholder?: string;

  /**
   * Whether the component is select only. This means the input field is read-only and you cannot
   * type to filter results but you can still select options.
   *
   * When enabled, any `autocomplete` property values are ignored and the component effectively uses
   * `aria-autocomplete="none"`.
   */
  @property({ type: Boolean, reflect: true, attribute: 'select-only' }) selectOnly?: boolean;

  /** Whether the text field is a required field. */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /** @internal The selected items. */
  @state() selectedItems: Array<ComboboxItem<T, U>> = [];

  /** When set will cause the control to show it is valid after reportValidity is called. */
  @property({ type: Boolean, attribute: 'show-valid' }) override showValid?: boolean;

  /**
   * The size of the combobox.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: ComboboxSize;

  /**
   * The shape of the combobox.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: ComboboxShape;

  /**
   * The value of the combobox. If `multiple` selection is enabled, then this will be an array of
   * values. Otherwise, it will be a single value.
   */
  @property() override value?: U | U[];

  /** @internal The wrapper element that is also the popover. */
  @query('[part="wrapper"]') wrapper?: HTMLSlotElement;

  /** @internal The aria-autocomplete value based on the component state. */
  get #ariaAutocomplete(): 'none' | 'inline' | 'list' | 'both' {
    if (this.selectOnly || this.autocomplete === 'off') {
      return 'none';
    }

    return this.autocomplete || 'both';
  }

  override connectedCallback(): void {
    super.connectedCallback();

    if (!this.input) {
      this.input =
        this.querySelector<HTMLInputElement>('input[slot="input"]') ||
        document.createElement('input');
      this.input.autocomplete = 'off';
      this.input.slot = 'input';

      if (!this.input.parentElement) {
        this.append(this.input);
      }
    }

    this.input.setAttribute('role', 'combobox');
    this.input.setAttribute('aria-autocomplete', this.#ariaAutocomplete);
    this.input.setAttribute('aria-expanded', 'false');
    this.input.setAttribute('aria-haspopup', 'listbox');

    this.#events.listen(this.input, 'click', this.#onInputClick);
    this.#events.listen(this.input, 'focus', this.#onFocus);
    this.#events.listen(this.input, 'keydown', this.#onInputKeydown);
    this.#events.listen(this.input, 'pointerdown', this.#onPointerDown);
    this.#events.listen(this.input, 'pointerup', this.#onPointerUp);

    this.#observer.observe(this);

    this.setFormControlElement(this);

    this.setAttributesTarget(this.input);

    /**
     * Light DOM styling workarounds:
     *
     * - `:host(:has())` in all browsers, https://github.com/w3c/csswg-drafts/issues/11859
     * - `::slotted(input)::placeholder` in Safari, https://bugs.webkit.org/show_bug.cgi?id=223814
     */
    const style = document.createElement('style');
    style.innerHTML = `
      sl-combobox:has(input:hover):not(:focus-within)::part(text-field) {
        --_bg-opacity: var(--sl-opacity-interactive-plain-hover);
      }
      sl-combobox[has-selected-items] input::placeholder {
        color: transparent;
      }
    `;
    this.prepend(style);
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();
    this.#cancelPendingActiveDescendantUpdate();

    super.disconnectedCallback();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('multiple')) {
      this.listbox?.setAttribute('aria-multiselectable', Boolean(this.multiple).toString());

      this.#updateSelectedItems();
    }

    if (changes.has('groupSelected')) {
      if (this.groupSelected) {
        this.#addSelectedGroup();
      } else {
        this.#removeSelectedGroup();
      }
    }

    if (changes.has('labelId')) {
      const previousLabelId = changes.get('labelId'),
        ariaLabel = this.input.getAttribute('aria-label'),
        ariaLabelledBy = this.input.getAttribute('aria-labelledby'),
        hasExplicitAccessibleName = Boolean(
          ariaLabel || (ariaLabelledBy && ariaLabelledBy !== previousLabelId)
        );

      if (!this.labelId || ariaLabel) {
        if (ariaLabelledBy === previousLabelId) {
          this.input.removeAttribute('aria-labelledby');
        }
      } else if (!hasExplicitAccessibleName) {
        this.input.setAttribute('aria-labelledby', this.labelId);
      }
    }

    const optionsConfigChanged =
      changes.has('options') ||
      changes.has('optionDisabledPath') ||
      changes.has('optionGroupPath') ||
      changes.has('optionLabelPath') ||
      changes.has('optionSelectedPath') ||
      changes.has('optionValuePath');

    if (optionsConfigChanged) {
      if (this.options) {
        this.items = this.#prepareOptions(this.options);

        this.listbox?.remove();
        this.listbox = this.shadowRoot!.createElement('sl-listbox');
        this.listbox.items = this.items;
        this.listbox.renderer = (item, index: number) =>
          this.#renderItem(item as ComboboxItem<T, U>, index);
        this.appendChild(this.listbox);
        this.#useVirtualList = true;

        // The items have been recreated, so make sure we don't hold on to an outdated current item
        if (this.currentItem && this.currentItem !== this.createCustomOption) {
          const { current, value } = this.currentItem;

          this.#updateCurrent(
            this.items.find(item => item.type === 'option' && item.value === value),
            'instant',
            { visual: !!current }
          );
        }
      } else if (changes.get('options')) {
        this.items = [];
        this.#useVirtualList = false;
      }
    }

    const usesOptionsApi =
      this.options !== undefined ||
      (changes.has('options') && changes.get('options') !== undefined);

    if (changes.has('value') && this.items.length) {
      this.#updateSelectedItems();
    } else if (optionsConfigChanged && usesOptionsApi) {
      if (
        changes.has('value') ||
        (this.value !== undefined && !changes.has('optionSelectedPath'))
      ) {
        this.#updateSelectedItems();
      } else {
        this.#updateSelectedItemsFromItems();
      }

      if (!this.items.length) {
        this.#updateTextFieldValue();
        this.#updateValue(!this.#isInitialRender);
        this.#isInitialRender = false;
      }
    }

    if (changes.has('selectedItems')) {
      // Workaround for Safari not allowing `::slotted(input)::placeholder`
      // See https://bugs.webkit.org/show_bug.cgi?id=223814
      this.toggleAttribute(
        'has-selected-items',
        Boolean(this.multiple && this.selectedItems.length > 0)
      );
      if (this.items.length) {
        this.#updateTextFieldValue();
        this.#updateValue(!this.#isInitialRender);
        this.#isInitialRender = false;
      }
    }

    if (changes.has('required')) {
      this.elementInternals.ariaRequired = Boolean(this.required).toString();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('autocomplete')) {
      this.input.setAttribute('aria-autocomplete', this.autocomplete || 'both');
    }

    if (changes.has('autocomplete') || changes.has('selectOnly')) {
      const value = this.#ariaAutocomplete;

      // Warn developers about conflicting configuration
      if (isDevMode() && this.selectOnly && this.autocomplete && this.autocomplete !== 'off') {
        console.warn(
          `sl-combobox: The 'autocomplete="${this.autocomplete}"' property is ignored when 'selectOnly' is true. ` +
            'Select-only comboboxes have a read-only input field and therefore cannot have autocomplete. ' +
            'The component will use aria-autocomplete="none" instead.'
        );
      }

      // Set ARIA-compliant aria-autocomplete value (maps 'off' to 'none')
      this.input.setAttribute('aria-autocomplete', value);
      this.input.readOnly = !!this.selectOnly || !this.interactive;
    }

    if (changes.has('actuallyDisabled')) {
      this.input.disabled = this.actuallyDisabled;
    }

    if (changes.has('interactive') && !this.interactive) {
      this.wrapper?.hidePopover();
    }

    if (
      changes.has('filterResults') &&
      changes.get('filterResults') &&
      !this.filterResults &&
      this.#useVirtualList
    ) {
      this.items = this.items.map(o => ({ ...o, visible: true }));
      this.listbox!.items = this.items;
    }

    if (changes.has('required')) {
      this.updateValidity();
    }

    // Don't set name on the input - we use ElementInternals for form submission
    // The input should not submit its value directly to avoid duplicate/incorrect submissions
    if (changes.has('name') && this.input.hasAttribute('name')) {
      this.input.removeAttribute('name');
    }
  }

  /* oxlint-disable slds/text-field-has-label -- aria-label/aria-labelledby are forwarded to the internal input via ObserveAttributesMixin */
  override render(): TemplateResult {
    return html`
      <sl-text-field
        @input=${this.#onInput}
        @keydown=${this.#onKeydown}
        @sl-blur=${this.#onTextFieldBlur}
        @sl-change=${this.#onTextFieldChange}
        @sl-focus=${this.#onTextFieldFocus}
        @sl-form-control=${this.#onTextFieldFormControl}
        @sl-update-state=${this.#onTextFieldUpdateState}
        ?disabled=${this.actuallyDisabled}
        ?readonly=${this.selectOnly || !this.interactive}
        ?required=${this.required}
        part="text-field"
        placeholder=${ifDefined(
          this.multiple && this.selectedItems.length ? undefined : this.placeholder
        )}
        show-validity=${ifDefined(this.showValidity)}
        shape=${ifDefined(this.shape)}
        size=${ifDefined(this.size)}>
        ${
          this.multiple && this.selectedItems.length
            ? html`
                <sl-tag-list
                  ?disabled=${!this.interactive}
                  aria-label=${msg('Selected options', { id: 'sl.combobox.selectedOptions' })}
                  shape=${ifDefined(this.shape)}
                  size=${ifDefined(this.size)}
                  slot="prefix"
                  stacked>
                  ${repeat(
                    this.selectedItems,
                    item => item,
                    item => html`
                      <sl-tag
                        @sl-remove=${(event: SlRemoveEvent) => {
                          event.stopPropagation();
                          this.#onRemove(item, event);
                        }}
                        ?disabled=${!this.interactive}
                        ?removable=${this.interactive}>
                        ${item.label}
                      </sl-tag>
                    `
                  )}
                </sl-tag-list>
              `
            : nothing
        }
        <slot name="input" slot="input"></slot>
        <button
          @click=${this.#onButtonClick}
          ?disabled=${!this.interactive}
          aria-expanded=${this.input?.getAttribute('aria-expanded') ?? 'false'}
          aria-label=${msg('Options', { id: 'sl.combobox.options' })}
          slot="suffix"
          tabindex="-1">
          <sl-icon name="chevron-down"></sl-icon>
        </button>
      </sl-text-field>

      <slot
        ${anchor({
          element: this,
          offset: Combobox.offset,
          position: 'bottom-start',
          viewportMargin: Combobox.viewportMargin
        })}
        @beforetoggle=${this.#onBeforeToggle}
        @click=${this.#onOptionClick}
        @slotchange=${() => this.#onSlotChange()}
        @toggle=${this.#onToggle}
        part="wrapper"
        popover
        tabindex="-1"></slot>
    `;
  }
  /* oxlint-enable slds/text-field-has-label */

  /** @internal */
  override focus(options?: FocusOptions): void {
    this.input?.focus(options);
  }

  override getLocalizedValidationMessage(): string {
    if (this.validity.valueMissing) {
      return this.multiple
        ? msg('Please select at least one option.', {
            id: 'sl.combobox.validation.valueMissingMultiple'
          })
        : msg('Please select an option.', { id: 'sl.combobox.validation.valueMissing' });
    } else {
      return super.getLocalizedValidationMessage();
    }
  }

  /** @internal */
  override updateInternalValidity(): void {
    if (!this.validity.customError) {
      this.elementInternals.setValidity(
        { valueMissing: this.required && this.selectedItems.length === 0 },
        msg('Please choose an option from the list.', { id: 'sl.select.validation.valueMissing' })
      );
    }
  }

  #onBeforeToggle(event: ToggleEvent): void {
    const expanded = event.newState === 'open',
      button = this.renderRoot.querySelector<HTMLButtonElement>('button[slot="suffix"]');

    button?.setAttribute('aria-expanded', expanded.toString());

    if (event.newState === 'open') {
      this.input.setAttribute('aria-expanded', 'true');
      this.wrapper!.style.inlineSize = `${this.getBoundingClientRect().width}px`;
    } else {
      this.input.setAttribute('aria-expanded', 'false');
      this.#popoverJustClosed = true;
    }

    this.requestUpdate();
  }

  #onButtonClick(): void {
    // Prevents the popover from reopening immediately after it was just closed
    if (!this.#popoverJustClosed) {
      this.wrapper?.togglePopover();
      this.input.focus();
    }
  }

  #onClick(event: Event): void {
    if (
      event
        .composedPath()
        .find(el => el instanceof HTMLElement && el.matches('button[slot="suffix"]'))
    ) {
      // If the user clicked the button, do nothing. The button click handler will handle it.
      return;
    }

    if (event.target === this) {
      this.input.focus();
    }
  }

  #onFocus(): void {
    if (this.#pointerDown && this.interactive) {
      this.wrapper?.showPopover();
    }
  }

  #onFocusout(event: FocusEvent): void {
    const relatedTarget = event.relatedTarget,
      leavingComponent =
        !(relatedTarget instanceof Node) ||
        (!this.contains(relatedTarget) && !this.renderRoot.contains(relatedTarget));

    if (leavingComponent) {
      this.wrapper?.hidePopover();

      // If we are leaving the component, make sure the input value reflects the selected items
      this.#updateCreateCustomOption();
      this.#updateTextFieldValue();
      this.#updateFilteredOptions();
      this.updateValidity();
    }
  }

  #onInput(event: InputEvent): void {
    const value = this.input.value;

    this.wrapper?.showPopover();

    if (!this.multiple && !value && this.selectedItems.length) {
      this.#removeSelectedOption(this.selectedItems[0]);
      this.#updateCreateCustomOption();
      this.#updateCurrent();
      this.#updateFilteredOptions(value);
      this.#updateValue();
      return;
    }

    let item: ComboboxItem<T, U> | undefined = undefined;

    if (
      event.inputType !== 'deleteContentBackward' &&
      (this.autocomplete === 'inline' || this.autocomplete === 'both')
    ) {
      item = this.items.find(
        i =>
          i.type === 'option' &&
          !i.disabled &&
          i.label.toLowerCase().startsWith(value.toLowerCase())
      );

      if (item) {
        this.input.value = item.label;
        this.input.setSelectionRange(value.length, item.label.length);
      }
    } else {
      item = this.#findItemByValue(value as U, item => !item.disabled);
    }

    if (this.allowCustomValues && !item) {
      this.#updateCreateCustomOption(value);
      this.#updateCurrent(this.createCustomOption);
    } else {
      this.#updateCurrent(item);
    }

    this.#updateFilteredOptions(value);
    this.updateState({ dirty: true });
    this.updateValidity();
  }

  #onInputClick(): void {
    if (!this.interactive) {
      return;
    }

    this.wrapper?.showPopover();

    if (!this.multiple && !this.#popoverOpenedViaKeyboard) {
      // Mouse-open should keep AT context without applying visual current highlight.
      if (this.currentItem) {
        this.currentItem.current = false;
      }
      this.currentItem?.element?.removeAttribute('current');
      this.listbox?.querySelector('[current]')?.removeAttribute('current');

      const selectedItem = this.selectedItems[0] ?? this.items.find(i => i.selected);

      if (selectedItem) {
        this.#updateCurrent(selectedItem, 'instant', { visual: false });
      } else {
        const selectedOption =
          this.querySelector<Option>('sl-option[selected]') ??
          this.querySelector<Option>('sl-option');

        if (selectedOption) {
          selectedOption.id ||= `sl-combobox-option-${nextUniqueId++}`;
          this.input.setAttribute('aria-activedescendant', selectedOption.id);
        }
      }
    }
  }

  /**
   * Runs on the input itself, before the text field's listener that submits the form on Enter.
   * While the listbox is open with a current option, Enter (de)selects that option (or does nothing
   * when it is disabled), so it must not submit the form as well.
   */
  #onInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && this.currentItem && this.wrapper?.matches(':popover-open')) {
      event.preventDefault();
    }
  }

  #onKeydown(event: KeyboardEvent): void {
    if (!this.interactive || !event.composedPath().includes(this.input)) {
      return;
    }

    const isSelectOnlySpace = !!this.selectOnly && event.key === ' ';

    if (event.key === 'Enter' || isSelectOnlySpace) {
      if (isSelectOnlySpace) {
        event.preventDefault();
      }

      if (this.allowCustomValues && this.currentItem === this.createCustomOption) {
        this.#addCustomOption(this.input.value);
      } else if (this.currentItem?.custom && this.currentItem?.option) {
        this.#removeCustomOption(this.currentItem);
      } else if (this.currentItem && !this.currentItem.disabled) {
        this.#toggleSelectedOption(this.currentItem);
        this.#updateFilteredOptions();
        this.#updateCreateCustomOption();

        if (!this.multiple) {
          this.wrapper?.hidePopover();
        }
      }
    } else if (
      !this.wrapper?.matches(':popover-open') &&
      ['ArrowDown', 'ArrowUp'].includes(event.key)
    ) {
      this.#popoverOpenedViaKeyboard = true;
      this.wrapper?.showPopover();
    } else if (['ArrowDown', 'ArrowUp', 'End', 'Home'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();

      // Limit navigation to the visible options; disabled options stay reachable so assistive
      // technology users can discover them, but they cannot be selected.
      const items = this.items.filter(i => i.type === 'option' && i.visible);

      if (items.length === 0) {
        return;
      }

      let delta = 0,
        index = -1;

      if (this.currentItem) {
        index = items.indexOf(this.currentItem);
      }

      switch (event.key) {
        case 'ArrowDown':
          delta = 1;
          break;
        case 'ArrowUp':
          if (index === -1) {
            index = items.length;
          }
          delta = -1;
          break;
        case 'Home':
          index = 0;
          break;
        case 'End':
          index = items.length - 1;
          break;
      }

      index = (index + delta + items.length) % items.length;

      this.#updateCurrent(items[index], 'auto');
    } else if (event.key === 'Escape') {
      // Prevents the Escape key event from bubbling up, so that pressing 'Escape' inside the combobox
      // does not close parent containers (such as dialogs).
      event.stopPropagation();
    }
  }

  #onOptionClick(event: Event): void {
    const element = event.composedPath().find((el): el is Option => el instanceof Option);

    if (element instanceof CreateCustomOption) {
      this.#addCustomOption(element.value as string);
    } else if (element?.id) {
      const item = this.items.find(i => i.id === element.id && i.visible && !i.disabled);
      if (!item) {
        return;
      }

      this.#toggleSelectedOption(item);
      this.#updateCurrent();
      this.#updateFilteredOptions();
      this.#updateCreateCustomOption();

      this.input.focus();

      if (!this.multiple) {
        this.wrapper?.hidePopover();
      }
    }
  }

  #onPointerDown(): void {
    this.#pointerDown = true;
  }

  #onPointerUp(): void {
    this.#pointerDown = false;
  }

  #onRemove(item: ComboboxItem<T, U>, event?: SlRemoveEvent): void {
    const nextFocusedItem = event ? this.#getNextSelectedTagItem(item) : undefined;

    this.#removeSelectedOption(item);
    this.#updateFilteredOptions();
    this.#updateCurrent();

    if (this.#popoverJustClosed) {
      this.wrapper?.showPopover();
    }

    if (event) {
      void this.updateComplete.then(() => {
        requestAnimationFrame(() => this.#focusSelectedTag(nextFocusedItem));
      });
    }
  }

  #getVisibleRemovableTags(): Tag[] {
    return Array.from(this.renderRoot.querySelectorAll<Tag>('sl-tag')).filter(
      tag => tag.removable && tag.style.display !== 'none'
    );
  }

  #getNextSelectedTagItem(item: ComboboxItem<T, U>): ComboboxItem<T, U> | undefined {
    const tags = Array.from(this.renderRoot.querySelectorAll<Tag>('sl-tag')),
      visibleTags = new Set(this.#getVisibleRemovableTags()),
      visibleTagItems = tags
        .map((tag, index) => ({ item: this.selectedItems[index], tag }))
        .filter(({ item, tag }) => item && visibleTags.has(tag)),
      index = visibleTagItems.findIndex(({ item: tagItem }) => tagItem === item);

    return visibleTagItems[index + 1]?.item ?? visibleTagItems[index - 1]?.item;
  }

  #focusSelectedTag(item?: ComboboxItem<T, U>): void {
    const tags = Array.from(this.renderRoot.querySelectorAll<Tag>('sl-tag')),
      tag = item ? tags[this.selectedItems.indexOf(item)] : undefined,
      focusTarget = tag && tag.style.display !== 'none' ? tag : this.#getVisibleRemovableTags()[0];

    if (focusTarget) {
      focusTarget.focus();
    } else {
      this.input.focus();
    }
  }

  /** Updates the list of options and the listbox link with the text input. */
  #onSlotChange(): void {
    this.listbox = this.wrapper
      ?.assignedElements({ flatten: true })
      .find(el => el instanceof Listbox) as Listbox<ComboboxItem<T, U>>;

    if (this.listbox) {
      this.listbox.id ||= `sl-combobox-listbox-${nextUniqueId++}`;
      this.input.setAttribute('aria-controls', this.listbox.id);

      if (this.multiple) {
        this.listbox.setAttribute('aria-multiselectable', 'true');
      } else {
        this.listbox.removeAttribute('aria-multiselectable');
      }

      if (this.#useVirtualList) {
        this.listbox.items = this.items;
      } else if (this.listbox.childElementCount) {
        const { hasSelected, items, selectedItems } = this.#getListboxOptions(this.listbox);

        this.items = items;
        this.selectedItems = selectedItems;

        // The selected option can be set either via:
        // - The `selected` attribute on the option -> call `#updateValue`
        // - The `value` property -> call `#updateSelectedItems`
        if (hasSelected) {
          this.#updateValue(false);
        } else {
          this.#updateSelectedItems();
        }
      } else {
        // When using `@for` syntax in Angular templates to render options,the options will
        // render *after* the slotchange event has fired. In order to work around that, we
        // listen for the next slotchange event on the listbox and handle it there.
        this.listbox.renderRoot.addEventListener('slotchange', () => this.#onSlotChange(), {
          once: true
        });
      }
    } else {
      this.input.removeAttribute('aria-controls');
      this.items = [];
    }
  }

  #onTextFieldBlur(event: SlBlurEvent): void {
    event.preventDefault();
    event.stopPropagation();

    this.blurEvent.emit();
    this.updateState({ touched: true });
  }

  #onTextFieldChange(event: SlChangeEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  #onTextFieldFocus(event: SlFocusEvent): void {
    event.preventDefault();
    event.stopPropagation();

    this.focusEvent.emit();
  }

  #onTextFieldFormControl(event: SlFormControlEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  #onTextFieldUpdateState(event: SlUpdateStateEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  #onToggle(event: ToggleEvent): void {
    if (event.newState === 'open') {
      if (!this.multiple) {
        const index = this.items.findIndex(i => i.selected);

        if (index !== -1) {
          this.listbox?.scrollToIndex(index, { block: 'start' }); // ideally we would use `nearest` here, but Safari and Firefox don't support it, causing inconsistency in scroll behavior across browsers.
        } else {
          this.listbox?.scrollIntoView({ block: 'start' });
        }

        const selectedOptionElement = this.listbox?.querySelector<Option>('sl-option[selected]');
        const selectedItem =
          this.selectedItems[0] ??
          this.items.find(
            i => i.selected || (selectedOptionElement && i.id === selectedOptionElement.id)
          );

        if (selectedItem) {
          this.#updateCurrent(selectedItem, 'instant', {
            visual: this.#popoverOpenedViaKeyboard
          });
        } else if (selectedOptionElement?.id) {
          // Fallback for timing-sensitive open paths where internal item state
          // has not synchronized yet. Keep AT context without visual highlight.
          this.input.setAttribute('aria-activedescendant', selectedOptionElement.id);
        }
      }

      this.#popoverOpenedViaKeyboard = false;
    } else {
      this.#popoverJustClosed = false;
      this.#updateCurrent();
    }
  }

  #getListboxOptions(listbox: HTMLElement): {
    hasSelected: boolean;
    items: Array<ComboboxItem<T, U>>;
    selectedItems: Array<ComboboxItem<T, U>>;
  } {
    let hasSelected = false,
      selectedItems: Array<ComboboxItem<T, U>> = [];

    const items = Array.from(listbox.children)
      .flatMap(el => this.#flattenOptions(el))
      .filter(el => !(el instanceof CreateCustomOption))
      .map(el => {
        el.id ||= `sl-combobox-option-${nextUniqueId++}`;

        this.optionLabelPath ??= 'label' as PathKeys<T>;
        this.optionValuePath ??= 'value' as PathKeys<T>;

        const label = el.textContent?.trim(),
          value = (el.value ?? label) as U,
          group = el.closest('sl-option-group')?.label || undefined,
          selected = !el.disabled && el.selected;

        const item: ComboboxItem<T, U> = {
          id: el.id,
          element: el,
          group,
          label,
          option: {
            [this.optionLabelPath || 'label']: label,
            [this.optionValuePath || 'value']: value
          } as T,
          // Read from the element, since it may be enabled or disabled after the items are created
          get disabled() {
            return el.disabled;
          },
          selected,
          type: 'option',
          value,
          visible: true
        };

        if (selected) {
          hasSelected = true;

          selectedItems = [...selectedItems, item];
        }

        // Ensure the option has an aria-selected attribute
        el.selected = selected;
        el.setAttribute('aria-selected', Boolean(selected).toString());

        return item;
      });

    return { hasSelected, items, selectedItems };
  }

  #addCustomOption(value: string): void {
    if (!value.trimEnd()) {
      return;
    }

    let option: T | undefined = undefined;
    if (this.optionLabelPath) {
      option = {} as T;
      setValueByPath(option, this.optionLabelPath, value as Path<T, PathKeys<T>>);

      if (this.optionValuePath) {
        setValueByPath(option, this.optionValuePath, value as Path<T, PathKeys<T>>);
      }
    } else {
      option = value as unknown as T;
    }

    const item: ComboboxItem<T, U> = {
      id: `sl-combobox-custom-option-${nextUniqueId++}`,
      custom: true,
      label: value,
      option,
      selected: true,
      type: 'option',
      value: value as U,
      visible: true
    };

    this.items = [item, ...this.items];

    if (this.#useVirtualList) {
      this.listbox!.items = this.items;
    } else {
      const el = (item.element ||= this.shadowRoot!.createElement(
        'sl-combobox-custom-option'
      )) as CustomOption;
      el.id = item.id;
      el.innerText = value;
      el.selected = true;
      el.value = value;
      el.setAttribute('aria-selected', 'true');

      if (!el.parentElement) {
        this.listbox?.prepend(el);
      }
    }

    this.#addSelectedOption(item);
    this.#updateCreateCustomOption();
    this.#updateCurrent(item);
  }

  #removeCustomOption(item?: ComboboxItem<T, U>): void {
    if (!item) {
      return;
    }

    this.items = this.items.filter(i => i !== item);

    this.selectedItems = this.selectedItems.filter(i => i !== item);

    if (this.#useVirtualList) {
      this.listbox!.items = this.items;
    } else {
      item.element?.remove();
    }
  }

  #addGroupedOption(item: ComboboxItem<T, U>): void {
    this.#addSelectedGroup();

    const groupedItem = { ...item, selected: true, visible: true };

    let index = 0;
    if (this.items[0].type === 'group') {
      index = this.items.findIndex(i => i !== this.items[0] && i.type === 'group');
      index = Math.max(0, index);
    } else {
      index = this.items.findIndex(i => !(i.element instanceof GroupedOption));
      index = Math.max(0, index);
    }

    // Insert the new grouped option *after* any existing grouped options
    this.items = [...this.items.slice(0, index), groupedItem, ...this.items.slice(index)];

    this.selectedItems = [...this.selectedItems, groupedItem];

    if (this.#useVirtualList) {
      this.listbox!.items = this.items.filter(i => i.visible);
    } else {
      const el = (groupedItem.element = this.shadowRoot!.createElement(
        'sl-combobox-grouped-option'
      ));
      el.group = groupedItem.group;
      el.id = groupedItem.id;
      el.innerText = groupedItem.label;
      el.selected = true;
      el.setAttribute('aria-selected', 'true');

      if (!el.parentElement) {
        this.#selectedGroup?.append(el);
      }
    }
  }

  #removeGroupedOption(item: ComboboxItem<T, U>): void {
    const originalItem = this.items.find(i => i !== item && i.id === item.id);
    if (originalItem) {
      originalItem.selected = false;
      originalItem.visible = true;

      if (originalItem.element instanceof Option) {
        originalItem.element.selected = false;
        originalItem.element.style.display = '';
        originalItem.element.setAttribute('aria-selected', 'false');
      }
    }

    this.items = this.items.filter(i => i !== item);
    this.selectedItems = this.selectedItems.filter(i => i !== item);

    if (this.#useVirtualList) {
      this.listbox!.items = this.items.filter(i => i.visible);
    } else {
      item.element?.remove();
      item.element = undefined;
    }
    this.#updateCurrent(this.items.find(i => i.id === item.id));

    if (this.selectedItems.length === 0) {
      this.#removeSelectedGroup();
    }
  }

  #addSelectedGroup(): void {
    if (this.#useVirtualList) {
      if (
        this.items[0].label === msg('Selected', { id: 'sl.common.selected' }) &&
        this.items[0].type === 'group'
      ) {
        return;
      }

      const selectedHeader: ComboboxItem = {
        id: `sl-combobox-option-group-${nextUniqueId++}`,
        label: msg('Selected', { id: 'sl.common.selected' }),
        type: 'group',
        visible: true
      };

      if (this.optionGroupPath) {
        this.items = [selectedHeader, ...this.items];
      } else {
        const allOptionsHeader: ComboboxItem = {
          id: `sl-combobox-option-group-${nextUniqueId++}`,
          label: msg('All options', { id: 'sl.common.allOptions' }),
          type: 'group',
          visible: true
        };

        this.items = [selectedHeader, allOptionsHeader, ...this.items];
      }
    } else {
      this.#selectedGroup ||= this.shadowRoot!.createElement('sl-combobox-selected-group');
      this.#selectedGroup.hasGroups = !!this.listbox?.querySelector('sl-option-group');

      if (!this.#selectedGroup.parentElement) {
        this.listbox?.prepend(this.#selectedGroup);
      }
    }
  }

  #removeSelectedGroup(): void {
    if (this.#useVirtualList) {
      if (
        this.items[0].label === msg('Selected', { id: 'sl.common.selected' }) &&
        this.items[0].type === 'group'
      ) {
        this.items = this.items.slice(1);
      } else {
        return;
      }

      while (this.items[0].type !== 'group') {
        this.#removeGroupedOption(this.items[0]);
      }

      if (
        this.items[0].label === msg('All options', { id: 'sl.common.allOptions' }) &&
        this.items[0].type === 'group'
      ) {
        this.items = this.items.slice(1);
      }

      this.listbox!.items = this.items;
    } else {
      this.#selectedGroup?.remove();
      this.#selectedGroup = undefined;
    }
  }

  #addSelectedOption(item: ComboboxItem<T, U>): void {
    if (this.multiple) {
      if (this.groupSelected) {
        item.visible = false;

        this.#addGroupedOption(item);
      } else {
        item.selected = true;

        this.selectedItems = [...this.selectedItems, item];
      }
    } else {
      item.selected = true;

      this.selectedItems.forEach(item => this.#removeSelectedOption(item));
      this.selectedItems = [item];
    }

    item.current = false;
    this.#updateCurrent(this.selectedItems.find(i => i.id === item.id));

    if (item.element instanceof Option) {
      item.element.selected = item.selected;
      item.element.style.display = item.visible ? '' : 'none';
      item.element.setAttribute('aria-selected', Boolean(item.selected).toString());
    }
  }

  #removeSelectedOption(item: ComboboxItem<T, U>): void {
    const isGroupedOption =
      this.groupSelected &&
      this.items.some(candidate => candidate !== item && candidate.id === item.id);

    if (isGroupedOption) {
      this.#removeGroupedOption(item);
    } else {
      item.selected = false;

      this.selectedItems = this.selectedItems.filter(i => i !== item);

      if (item.custom) {
        this.#removeCustomOption(item);
      } else if (item.element instanceof Option) {
        item.element.selected = false;
        item.element.setAttribute('aria-selected', 'false');
      }
    }
  }

  #toggleSelectedOption(item?: ComboboxItem<T, U>, force?: boolean): void {
    if (!item || item.type !== 'option' || item.disabled) {
      return;
    }

    const selected = typeof force === 'boolean' ? force : !item.selected;

    if (selected) {
      this.#addSelectedOption(item);

      if (this.multiple && this.groupSelected) {
        void this.#scrollSelectedGroupIntoView();
      }
    } else {
      this.#removeSelectedOption(item);
    }
  }

  async #scrollSelectedGroupIntoView(): Promise<void> {
    await this.updateComplete;
    await this.listbox?.updateComplete;
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

    if (this.#useVirtualList) {
      this.listbox?.scrollToIndex(0, { block: 'start', behavior: 'auto' });
    } else {
      this.#selectedGroup?.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  }

  #flattenOptions(el: Element): Array<Option<T>> {
    if (el instanceof Option) {
      return [el as Option<T>];
    } else if (el instanceof OptionGroup) {
      return Array.from(el.children).flatMap(child => this.#flattenOptions(child));
    } else if (el instanceof HTMLSlotElement) {
      return Array.from(el.assignedElements({ flatten: true })).flatMap(child =>
        this.#flattenOptions(child)
      );
    }

    return [];
  }

  #isEqualValue(a: U | undefined, b: U | undefined): boolean {
    if (a === b) {
      return true;
    }

    if (this.#isStringCoercibleValue(a) && this.#isStringCoercibleValue(b)) {
      return a.toString() === b.toString();
    }

    return false;
  }

  #isStringCoercibleValue(value: unknown): value is string | number | boolean | bigint {
    switch (typeof value) {
      case 'bigint':
      case 'boolean':
      case 'number':
      case 'string':
        return true;
      default:
        return false;
    }
  }

  #findItemByValue(
    value: U | undefined,
    predicate: (item: ComboboxItem<T, U>) => boolean = () => true
  ): ComboboxItem<T, U> | undefined {
    return (
      this.items.find(item => item.type === 'option' && predicate(item) && item.value === value) ??
      this.items.find(
        item => item.type === 'option' && predicate(item) && this.#isEqualValue(item.value, value)
      )
    );
  }

  #prepareOptions(options: T[]): Array<ComboboxItem<T, U>> {
    if (this.optionGroupPath) {
      const groups = Object.groupBy(options, option =>
        getStringByPath(option, this.optionGroupPath!)
      );

      return Object.keys(groups).reduce(
        (acc, group) => {
          return [
            ...acc,
            {
              id: `sl-combobox-option-group-${nextUniqueId++}`,
              label: group,
              type: 'group',
              visible: true
            },
            ...groups[group]!.map(option =>
              this.#prepareOption(option, options.indexOf(option), group)
            )
          ];
        },
        [] as Array<ComboboxItem<T, U>>
      );
    } else {
      return options.map((option, index) => this.#prepareOption(option, index));
    }
  }

  #prepareOption(option: T, index: number, group?: string): ComboboxItem<T, U> {
    const disabled = this.optionDisabledPath
        ? !!getValueByPath(option, this.optionDisabledPath)
        : false,
      label = this.optionLabelPath
        ? getStringByPath(option, this.optionLabelPath)
        : (option as unknown as { toString(): string }).toString();

    return {
      group,
      id: `sl-combobox-option-${nextUniqueId++}`,
      index,
      label,
      option,
      disabled,
      selected:
        !disabled && this.optionSelectedPath
          ? !!getValueByPath(option, this.optionSelectedPath)
          : false,
      type: 'option',
      value: (this.optionValuePath ? getValueByPath(option, this.optionValuePath) : option) as U,
      visible: true
    };
  }

  #renderItem(item: ComboboxItem<T, U>, index: number): Element {
    if ('option' in item) {
      let tagName: 'sl-option' | 'sl-combobox-custom-option' | 'sl-combobox-grouped-option' =
        'sl-option';
      if (item.custom) {
        tagName = 'sl-combobox-custom-option';
      } else if (this.groupSelected && item.selected) {
        tagName = 'sl-combobox-grouped-option';
      }

      const el = (item.element = this.shadowRoot!.createElement(tagName));
      el.id = item.id;
      el.disabled = !!item.disabled;
      el.innerText = item.label;
      el.selected = !!item.selected;
      el.value = item.value;
      el.setAttribute('aria-selected', item.selected ? 'true' : 'false');

      // aria-posinset / aria-setsize for the virtual list: delegate to the listbox cache so the
      // logic lives in one place. For non-virtual (slotted) options the listbox already applies
      // these in its #onSlotChange → #applyFlattenedOptionAccessibility path.
      const flattenedPosition = this.listbox!.getFlattenedPosition(item);

      if (flattenedPosition !== -1) {
        el.setAttribute('aria-posinset', (flattenedPosition + 1).toString());
        el.setAttribute('aria-setsize', this.listbox!.getFlattenedSetSize().toString());
      }

      // Add group context to accessible name for Safari/VoiceOver compatibility
      if (item.group) {
        el.setAttribute('aria-label', `${item.label} (${item.group})`);
      }

      if (el instanceof GroupedOption) {
        el.group = item.group;
      }

      if (item.current) {
        el.setAttribute('current', '');
      }

      return el;
    } else if (item.custom) {
      const el = (item.element = this.shadowRoot!.createElement(
        'sl-combobox-create-custom-option'
      ));
      el.id = item.id;
      el.value = item.label;

      if (item.current) {
        el.setAttribute('current', '');
      }

      return el;
    } else {
      const el = (item.element = this.shadowRoot!.createElement('sl-option-group-header'));
      el.divider = index !== 0;
      el.innerText = item.label;

      return el;
    }
  }

  #updateCreateCustomOption(labelAndValue?: string): void {
    if (labelAndValue?.trim()) {
      if (this.createCustomOption) {
        this.createCustomOption.label = labelAndValue;
        this.createCustomOption.value = labelAndValue as U;
      } else {
        this.createCustomOption = {
          custom: true,
          id: `sl-combobox-create-custom-option-${nextUniqueId++}`,
          label: labelAndValue,
          type: 'option',
          value: labelAndValue as U,
          visible: true
        };

        this.items = [this.createCustomOption, ...this.items];
      }

      if (this.#useVirtualList) {
        this.listbox!.items = this.items;
      } else {
        this.createCustomOption.element ||= this.shadowRoot!.createElement(
          'sl-combobox-create-custom-option'
        );
        this.createCustomOption.element.id = this.createCustomOption.id;

        if (!this.createCustomOption.element.parentElement) {
          this.listbox?.prepend(this.createCustomOption.element);
        }
      }

      // Set or update the textContent and value of the custom option
      if (this.createCustomOption.element) {
        (this.createCustomOption.element as Option).value = labelAndValue;
      }
    } else if (this.createCustomOption) {
      this.items = this.items.filter(i => i !== this.createCustomOption);

      if (this.#useVirtualList) {
        this.listbox!.items = this.items;
      } else {
        this.createCustomOption.element?.remove();
      }

      this.createCustomOption = undefined;
    }
  }

  /** Updates the options to reflect the current one. */
  #updateCurrent(
    option?: ComboboxItem<T, U>,
    scrollBehaviour: ScrollBehavior = 'instant',
    { visual = true }: { visual?: boolean } = {}
  ): void {
    if (this.currentItem) {
      this.currentItem.current = false;

      this.currentItem.element?.removeAttribute('current');
      this.listbox?.querySelector('[current]')?.removeAttribute('current');
    }

    if (!option || !option.visible) {
      this.currentItem = undefined;
      this.#cancelPendingActiveDescendantUpdate();
      this.input.removeAttribute('aria-activedescendant');
      return;
    }

    this.currentItem = option;
    if (this.currentItem) {
      let deferActiveDescendantUpdate = false;

      this.currentItem.current = visual;

      if (this.currentItem.element?.isConnected) {
        if (visual) {
          this.currentItem.element.setAttribute('current', '');
        } else {
          this.currentItem.element.removeAttribute('current');
        }

        if (!this.#isElementVisibleInListbox(this.currentItem.element)) {
          this.currentItem.element.scrollIntoView({ block: 'nearest', behavior: scrollBehaviour });
          deferActiveDescendantUpdate = this.#useVirtualList;
        }
      } else {
        const index = this.listbox?.items?.indexOf(this.currentItem) ?? -1;
        if (index !== -1) {
          this.listbox?.scrollToIndex(index, {
            block: 'nearest',
            behavior: scrollBehaviour
          });
          deferActiveDescendantUpdate = this.#useVirtualList;
        }
      }

      this.#setActiveDescendant(this.currentItem.id, deferActiveDescendantUpdate);
    }
  }

  #setActiveDescendant(id: string, defer = false): void {
    this.#cancelPendingActiveDescendantUpdate();

    if (!defer) {
      this.input.setAttribute('aria-activedescendant', id);
      return;
    }

    this.#pendingActiveDescendantFrame = requestAnimationFrame(() => {
      this.#pendingActiveDescendantFrame = requestAnimationFrame(() => {
        this.#pendingActiveDescendantFrame = undefined;

        // oxlint-disable-next-line typescript/no-floating-promises
        this.updateComplete.then(() => {
          if (this.isConnected && this.input.isConnected && this.currentItem?.id === id) {
            this.input.setAttribute('aria-activedescendant', id);
          }
        });
      });
    });
  }

  #cancelPendingActiveDescendantUpdate(): void {
    if (this.#pendingActiveDescendantFrame !== undefined) {
      cancelAnimationFrame(this.#pendingActiveDescendantFrame);
      this.#pendingActiveDescendantFrame = undefined;
    }
  }

  #isElementVisibleInListbox(element: Element): boolean {
    if (!this.listbox) {
      return true;
    }

    const elementRect = element.getBoundingClientRect(),
      listboxRect = this.listbox.getBoundingClientRect();

    return elementRect.top >= listboxRect.top && elementRect.bottom <= listboxRect.bottom;
  }

  #updateFilteredOptions(value?: string): void {
    if (!this.filterResults) {
      return;
    }

    let noMatch = true;

    this.items.forEach(item => {
      let match = !value;
      if (!match) {
        match = item.label.toLowerCase().startsWith(value!.toLowerCase());
      }

      if (noMatch && match) {
        noMatch = false;
      }

      item.visible = match;

      if (!this.#useVirtualList) {
        item.element!.style.display = match ? '' : 'none';
      }
    });

    if (this.#useVirtualList) {
      this.listbox!.items = this.items.filter(o => o.visible);
    }

    // Scroll the first item into view. Workaround for https://github.com/lit/lit/issues/4833
    this.listbox?.scrollToIndex(0);

    if (noMatch && value) {
      this.#noMatch ||= this.shadowRoot!.createElement('sl-combobox-no-match');
      this.#noMatch.value = value;
      this.listbox?.prepend(this.#noMatch);
    } else {
      this.#noMatch?.remove();
      this.#noMatch = undefined;
    }
  }

  /** Updates the selection based on the options & value. */
  #updateSelectedItems(): void {
    this.selectedItems.forEach(item => this.#removeSelectedOption(item));
    this.selectedItems = [];

    if (this.multiple) {
      if (!Array.isArray(this.value)) {
        return;
      }

      const selectedItems = new Set<ComboboxItem<T, U>>();
      this.value.forEach(value => {
        const item = this.#findItemByValue(
          value,
          item => !item.disabled && !selectedItems.has(item)
        );

        if (item) {
          selectedItems.add(item);
        }
      });

      selectedItems.forEach(item => this.#addSelectedOption(item));
    } else {
      const item = this.#findItemByValue(this.value as U | undefined, item => !item.disabled);

      if (item) {
        this.#addSelectedOption(item);
      }
    }
  }

  /** Updates the selection based on the selected state of the prepared items. */
  #updateSelectedItemsFromItems(): void {
    [...this.selectedItems].forEach(item => this.#removeSelectedOption(item));
    this.selectedItems = [];

    const selectedItems = this.items.filter(
      item => item.type === 'option' && item.selected && !item.disabled
    );

    if (this.multiple) {
      selectedItems.forEach(item => this.#addSelectedOption(item));
    } else if (selectedItems[0]) {
      this.#addSelectedOption(selectedItems[0]);
    }
  }

  /** Update the value in the text field. */
  #updateTextFieldValue(): void {
    if (this.multiple) {
      this.input.placeholder =
        this.selectedItems.map(i => i.label).join(', ') || this.placeholder || '';
      this.input.value = '';
    } else {
      const item = this.selectedItems.at(0);
      if (item) {
        this.input.value = item.label;
        this.input.setSelectionRange(-1, -1);
      } else {
        this.input.value = '';
      }
    }
  }

  /** Updates the value based on the current selection. */
  #updateValue(emitEvent = true): void {
    const values = this.selectedItems.map(i => i.value!);

    const isValueEqual = this.multiple
      ? Array.isArray(this.value) &&
        this.value.length === values.length &&
        values.every(v => (this.value as U[]).some(value => this.#isEqualValue(value, v)))
      : this.#isEqualValue(this.value as U | undefined, values[0]);

    // Do nothing if the value hasn't changed
    if (isValueEqual) {
      this.#updateFormValue();
      this.updateValidity();
      return;
    }

    this.value = this.multiple ? values : values[0];
    this.#updateFormValue();

    if (emitEvent) {
      this.changeEvent.emit(this.value);
      this.updateState({ dirty: true });
    }
    this.updateValidity();
  }

  /** Syncs the form value with the current selection. */
  #updateFormValue(): void {
    if (this.multiple) {
      const values = this.selectedItems.map(i => i.value!);
      this.elementInternals.setFormValue(values.join(', ') || null);
    } else {
      const item = this.selectedItems.at(0);
      if (item) {
        this.elementInternals.setFormValue(
          this.#useVirtualList && item.index !== undefined
            ? item.index.toString()
            : item.value?.toString() || item.label
        );
      } else {
        this.elementInternals.setFormValue(null);
      }
    }
  }
}
