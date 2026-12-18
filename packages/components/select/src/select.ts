import { LOCALE_STATUS_EVENT, localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { FormControlMixin } from '@sl-design-system/form';
import { Icon } from '@sl-design-system/icon';
import { Listbox, Option, OptionGroup } from '@sl-design-system/listbox';
import {
  type EventEmitter,
  EventsController,
  RovingTabindexController,
  anchor,
  event,
  isPopoverOpen
} from '@sl-design-system/shared';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlClearEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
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
import { property, query, queryAssignedElements, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import { SelectButton } from './select-button.js';
import nativeStyles from './select-native.css' with { type: 'css' };
import styles from './select.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-select': Select;
  }

  interface ShadowRoot {
    // Workaround for missing type in @open-wc/scoped-elements
    createElement<K extends keyof HTMLElementTagNameMap>(
      tagName: K,
      options?: ElementCreationOptions
    ): HTMLElementTagNameMap[K];
  }
}

export type SelectFill = 'ghost' | 'outline';
export type SelectShape = 'rect' | 'pill';
export type SelectSize = 'md' | 'lg';

/** The ARIA attributes that are proxied from the host to the native select. */
type ProxiedAriaAttribute = 'aria-describedby' | 'aria-label' | 'aria-labelledby';

/**
 * A form control that allows users to select one option from a list of options.
 *
 * In browsers that support customizable selects (`appearance: base-select`), the component renders
 * a native `<select>` element in its shadow root. Every `sl-option` is slotted into a native
 * `<option>`, so the browser takes care of the picker, keyboard navigation and accessibility, while
 * the options keep their own styling. Other browsers get a custom button and listbox that look the
 * same. Use `sl-select:state(native)` to tell the two apart.
 *
 * The native implementation needs the options to be direct children of `sl-select`. A select that
 * contains `sl-option-group` elements when it is first connected therefore uses the fallback, as do
 * all selects in browsers without support. Options forwarded through a `<slot>` are not supported
 * by the native implementation.
 *
 * @slot default - Place for `sl-option` and `sl-option-group` elements
 * @csspart listbox - Set `--sl-popover-max-block-size` and/or `--sl-popover-min-block-size` to control the minimum and maximum height of the dropdown (within the limits of the available screen real estate). Set `width` to override the default width (which matches the button width)
 * @csspart selected - The selected option element within the select's internal `sl-select-button`, exposed for styling via `<sl-select>`
 * @csspart selected-option - The container for the selected option within the select's internal `sl-select-button`, exposed for styling via `<sl-select>`
 * @csspart placeholder - The placeholder text when no option is selected within the select's internal `sl-select-button`, exposed for styling via `<sl-select>`
 * @csspart select - The native `<select>` element, when the browser supports customizable selects. Use `sl-select::part(select)::picker(select)` to style the dropdown.
 */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class Select<T = any> extends ObserveAttributesMixin(
  FormControlMixin(ScopedElementsMixin(ElementInternalsMixin(LitElement))),
  ['aria-describedby', 'aria-label', 'aria-labelledby']
) {
  /** @internal */
  static formAssociated = true;

  /** @internal The default offset of the listbox to the button. */
  static offset = 6;

  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon,
      'sl-listbox': Listbox,
      'sl-select-button': SelectButton
    };
  }

  /**
   * @internal Whether to render a native customizable `<select>`. Defaults to whether the browser
   * supports `appearance: base-select`. Only read when an instance is created, so changing it only
   * affects selects created afterwards.
   */
  static native: boolean = typeof CSS !== 'undefined' && CSS.supports('appearance', 'base-select');

  /** @internal */
  static override styles: CSSResultGroup = [styles, nativeStyles];

  /** @internal The default margin between the tooltip and the viewport. */
  static viewportMargin = 8;

  /** The values of the proxied ARIA attributes, when rendering the native select. */
  #ariaAttributes: Partial<Record<ProxiedAriaAttribute, string>> = {};

  /** Keep listbox labeling synced when proxied ARIA attributes on the button change. */
  #buttonAriaObserver = new MutationObserver(() => this.#syncListboxLabeling());

  /** Shared observer config for proxied ARIA attributes on the button. */
  #buttonAriaObserverOptions: MutationObserverInit = {
    attributes: true,
    attributeFilter: ['aria-label', 'aria-labelledby']
  };

  /** Events controller. */
  #events = new EventsController(this, {
    click: this.#onClick,
    focusin: this.#onFocusin,
    focusout: this.#onFocusout
  });

  /** The initial state when the form was associated with the select. Used to reset the select. */
  #initialState?: T;

  /**
   * Track when focus is intentionally leaving the component (e.g. by clicking outside or tabbing
   * away). Set to true in #onFocusout when the listbox is open, and we're not already
   * programmatically closing it. Used to prevent restoring focus to the button when the user
   * intentionally moved focus elsewhere.
   */
  #focusLeavingComponent = false;

  /**
   * The last option that was rendered in the button's selected content. Used to avoid unnecessary
   * DOM updates.
   */
  #lastRenderedOption?: Option | null;

  /**
   * Whether this select renders a native `<select>`. Decided once, when the shadow root is
   * attached; undefined until then.
   */
  #native?: boolean;

  /** Maps the native `<option>` elements to the `sl-option` elements slotted into them. */
  #nativeOptions = new WeakMap<HTMLOptionElement, Option<T>>();

  /** Detect when options are added to the host, or a nested option group and clear the cache. */
  #observer = new MutationObserver(records => {
    this.#rovingTabindexController?.clearElementCache();

    if (this.#native && records.some(record => this.#isOptionsMutation(record))) {
      this.#onOptionsChange();
    }
  });

  /** Detect when the selected option content changes, so the button can refresh its cloned content. */
  #selectedOptionObserver = new MutationObserver(records =>
    this.#onSelectedOptionContentChange(records)
  );

  /** Tracks a scheduled largest-option-width recalculation frame. */
  #widthCalculationFrame?: number;

  /** Since we can't use `popovertarget`, we need to monitor the closing state manually. */
  #popoverClosing = false;

  /** Prevent duplicate blur emits within the same focus session. */
  #blurEmitted = false;

  /**
   * Tracks pointer events outside to emit blur. This is necessary because: - When the button has
   * focus and you click non-focusable content, focus doesn't move - So focusout never fires and
   * blur is never emitted
   */
  #outsidePointer?: AbortController;

  /** Manage keyboard navigation; the native select does this itself. */
  #rovingTabindexController? = new RovingTabindexController<Option>(this, {
    direction: 'vertical',
    elements: () => this.options || [],
    focusInIndex: (elements: Option[]) => {
      const index = elements.findIndex(el => el.selected);

      return index !== -1 ? index : elements.findIndex(el => !el.disabled);
    },
    isFocusableElement: (el: Option) => !el.disabled,
    listenerScope: (): HTMLElement => this.listbox!
  });

  /** @internal The container element for the selected option's content in the button's light DOM. */
  #selectedContentContainer?: HTMLElement;

  /**
   * @internal Since we move the aria-label to the button, we need to proxy it here,
   * otherwise the `<sl-form-validation-errors>` component will not be able to read it.
   */
  override get ariaLabel(): string {
    if (this.#native) {
      return this.#ariaAttributes['aria-label'] || '';
    }

    return this.button?.getAttribute('aria-label') || '';
  }

  /**
   * The button in the light DOM. Only exists when the browser does not support customizable
   * selects; otherwise the select renders a native `<select>` in its shadow root.
   */
  button?: SelectButton;

  /** @internal Emits when the focus leaves the component. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /** @internal Emits when the value changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<T | undefined>>;

  /** @internal Emits when the value is cleared. */
  @event({ name: 'sl-clear' }) clearEvent!: EventEmitter<SlClearEvent>;

  /** Will display a clear button when an option is selected. */
  @property({ type: Boolean, reflect: true }) clearable?: boolean;

  /**
   * The current option in the listbox. This is the option that will become the selected option if
   * the user presses Enter/Space.
   *
   * @internal
   */
  @state() currentOption?: Option<T>;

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

  /** @internal The clear button element. */
  @query('button.clear') clearButton?: HTMLButtonElement;

  /** @internal The listbox element that is also the popover. */
  @query('sl-listbox') listbox?: Listbox;

  /** @internal The native select element, when the browser supports customizable selects. */
  @query('select') nativeSelect?: HTMLSelectElement;

  /** @internal The width of the widest option, used to size the native select. */
  @state() optionSize?: number;

  /** @internal */
  @queryAssignedElements({ selector: 'sl-option-group', flatten: true })
  optionGroups?: OptionGroup[];

  /** @internal A flattened array of all options (even grouped ones). */
  get options(): Array<Option<T>> {
    const elements = this.#native
      ? Array.from(this.children)
      : (this.renderRoot
          ?.querySelector<HTMLSlotElement>('slot:not([name])')
          ?.assignedElements({ flatten: true }) ?? []);

    return elements.flatMap(element => this.#getAllOptions(element));
  }

  /** The placeholder text to show when no option is chosen. */
  @property() placeholder?: string;

  /** Whether the select is a required field. */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /**
   * The shape of the select.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: SelectShape;

  /** @internal The selected option in the listbox. */
  @state() @cssState('has-selection') selectedOption?: Option<T>;

  /** When set will cause the control to show it is valid after reportValidity is called. */
  @property({ type: Boolean, attribute: 'show-valid' }) override showValid?: boolean;

  /**
   * The size of the select.
   *
   * @default md
   */
  @property({ reflect: true }) size?: SelectSize;

  /**
   * The number of pixels from the top of the viewport the select should be hidden on scroll. Use
   * this when there is a sticky header you don't want dropdowns to fall on top of.
   */
  @property({ type: Number, attribute: 'hide-margin-top' }) rootMarginTop: number = 0;

  /** The value for the select, to be used in forms. */
  @property() override value?: T;

  override connectedCallback(): void {
    super.connectedCallback();

    this.setFormControlElement(this);

    // The native select also renders changes to the disabled state and label of options
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      ...(this.#native ? { attributes: true, attributeFilter: ['aria-label', 'disabled'] } : {})
    });

    // Listen for i18n updates and update the validation message
    this.#events.listen(window, LOCALE_STATUS_EVENT, this.#updateValueAndValidity);

    if (this.#native) {
      this.elementInternals.states.add('native');
      this.#onOptionsChange();

      return;
    }

    // This is a workaround because ARIA reflection elements are not yet available
    // everywhere. This may have changed by autumn 2025.
    if (!this.button) {
      this.button = this.shadowRoot!.createElement('sl-select-button');
      this.button.addEventListener('click', () => this.#onButtonClick());
      this.button.addEventListener('keydown', (event: KeyboardEvent) => this.#onKeydown(event));
      this.button.addEventListener('sl-clear', this.#onButtonClear);
      this.button.clearable = !!this.clearable;
      this.button.disabled = !!this.disabled;
      this.button.fill = this.fill;
      this.button.placeholder = this.placeholder;
      this.button.required = !!this.required;
      this.button.shape = this.shape;
      this.button.selected = this.selectedOption;
      this.button.showValid = !!this.showValid;
      this.button.showValidity = this.showValidity;
      this.button.size = this.size;
      this.button.tabIndex = this.disabled ? -1 : 0;
      this.button.setAttribute('aria-expanded', 'false');
      this.button.setAttribute('aria-haspopup', 'listbox');
      this.prepend(this.button);
    }

    this.setAttributesTarget(this.button);

    this.#buttonAriaObserver.observe(this.button, this.#buttonAriaObserverOptions);
    this.#observeSelectedOptionContent();
    this.#onSelectedOptionContentChange();
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();
    this.#buttonAriaObserver.disconnect();
    this.#selectedOptionObserver.disconnect();
    if (this.#widthCalculationFrame !== undefined) {
      cancelAnimationFrame(this.#widthCalculationFrame);
      this.#widthCalculationFrame = undefined;
    }
    this.#removeOutsidePointerListener();

    super.disconnectedCallback();
  }

  override attachShadow(init: ShadowRootInit): ShadowRoot {
    // Options in a group are not children of the host, so they cannot be slotted into a native
    // `<option>`; use the fallback for those.
    this.#native =
      (this.constructor as typeof Select).native && !this.querySelector(':scope > sl-option-group');

    if (!this.#native) {
      return super.attachShadow(init);
    }

    // The native select manages keyboard navigation itself
    this.removeController(this.#rovingTabindexController!);
    this.#rovingTabindexController = undefined;

    // Labels set before the decision was made, stay on the host until now
    this.removeAttribute('aria-label');
    this.removeAttribute('aria-labelledby');

    // The native select slots each `sl-option` into its own `<option>`, which requires manual
    // slot assignment.
    return super.attachShadow({ ...init, slotAssignment: 'manual' });
  }

  override attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    super.attributeChangedCallback(name, oldValue, newValue);

    if (
      this.#native === false ||
      !['aria-describedby', 'aria-label', 'aria-labelledby'].includes(name)
    ) {
      return;
    }

    if (newValue === null) {
      // Removing the label from the host (see below) also triggers this callback; keep the value.
      if (name === 'aria-describedby' || !this.#native) {
        delete this.#ariaAttributes[name as ProxiedAriaAttribute];
      }
    } else {
      this.#ariaAttributes[name as ProxiedAriaAttribute] = newValue;

      // The host has no role, so `aria-label` and `aria-labelledby` are not allowed on it. The
      // description stays, so the form field can keep adding and removing ids. Until the select
      // knows whether it is native, the fallback may still need the attribute.
      if (this.#native && name !== 'aria-describedby') {
        this.removeAttribute(name);
      }
    }

    this.#syncNativeLabeling();
  }

  formAssociatedCallback(): void {
    this.#initialState = this.value;
  }

  formResetCallback(): void {
    this.value = this.#initialState;
    this.changeEvent.emit(this.value);
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (this.button) {
      this.#updateButton(changes, this.button);
    }

    if (changes.has('clearable') || changes.has('disabled')) {
      this.#updateAriaKeyShortcuts();
    }

    if (changes.has('required')) {
      this.elementInternals.ariaRequired = Boolean(this.required).toString();

      this.#updateValueAndValidity();
    }

    if (changes.has('value')) {
      const selectedOption = this.options.find(option => option.value === this.value);

      if (selectedOption !== this.selectedOption) {
        this.#setSelectedOption(selectedOption, false);
      }
    }
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    if (this.#native) {
      // Labels are only known once the select is associated with its form field.
      requestAnimationFrame(() => this.#syncNativeLabeling());
      this.#scheduleLargestOptionWidthCalculation();

      return;
    }

    requestAnimationFrame(() => {
      if (this.listbox) {
        /**
         * Use ElementInternals element references so the button can reference the listbox across
         * the shadow DOM boundary. In the future, switch to `ariaControlsElements` property
         * (https://developer.mozilla.org/en-US/docs/Web/API/Element/ariaControlsElements) when
         * browser support is sufficient.
         */
        this.button!.elementInternals.ariaControlsElements = [this.listbox];
      }

      this.#syncListboxLabeling();
    });
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (this.#native) {
      this.#syncNativeSelect();
    }
  }

  override render(): TemplateResult {
    if (this.#native) {
      return html`${this.#renderNativeSelect()}${this.#renderClearButton()}`;
    }

    return html`
      <slot name="button"></slot>
      ${this.#renderClearButton()}
      <sl-listbox
        ${anchor({
          element: this.button,
          offset: Select.offset,
          position: 'bottom-start',
          rootMarginTop: this.rootMarginTop,
          viewportMargin: Select.viewportMargin
        })}
        @beforetoggle=${this.#onBeforetoggle}
        @click=${this.#onListboxClick}
        @keydown=${this.#onListboxKeydown}
        @mousedown=${this.#onListboxMousedown}
        @toggle=${this.#onToggle}
        part="listbox"
        popover>
        <slot @slotchange=${this.#onSlotchange}></slot>
      </sl-listbox>
    `;
  }

  override focus(options?: FocusOptions): void {
    if (this.#native) {
      this.nativeSelect?.focus(options);
    } else {
      this.button?.focus(options);
    }
  }

  #renderClearButton(): TemplateResult | typeof nothing {
    if (this.disabled || !this.clearable || !this.selectedOption) {
      return nothing;
    }

    return html`
      <button
        @click=${this.#onClearButtonClick}
        @focusin=${this.#onClearButtonFocusin}
        @focusout=${this.#onClearButtonFocusout}
        aria-label=${msg('Clear selection', { id: 'sl.select.clearSelection' })}
        class="clear">
        <sl-icon name="circle-xmark"></sl-icon>
        <sl-icon name="circle-xmark-solid"></sl-icon>
      </button>
    `;
  }

  #renderNativeSelect(): TemplateResult {
    const hasSelection = !!this.selectedOption,
      inlineSize = this.optionSize
        ? `max(0px, ${this.optionSize}px + var(--_clearable-width-adjustment, 0px))`
        : '100%';

    const renderOption = (option: Option<T>): TemplateResult => html`
      <option
        ?disabled=${option.disabled}
        aria-label=${ifDefined(option.getAttribute('aria-label') ?? undefined)}>
        <slot></slot>
      </option>
    `;

    // The direct children of the host, in the order they are rendered
    const items = Array.from(this.children).filter(
      (element): element is Option<T> | OptionGroup | HTMLHRElement =>
        element instanceof Option ||
        element instanceof OptionGroup ||
        element instanceof HTMLHRElement
    );

    return html`
      <select
        @change=${this.#onNativeChange}
        @focusin=${this.#onNativeFocusin}
        @keydown=${this.#onNativeKeydown}
        @toggle=${this.#onNativeToggle}
        ?disabled=${this.disabled}
        ?required=${this.required}
        aria-keyshortcuts=${ifDefined(this.#hasClearShortcut() ? 'Delete Backspace' : undefined)}
        part="select">
        <button>
          <span
            class="wrapper"
            part=${this.placeholder && !hasSelection ? 'placeholder' : 'selected-option'}
            style="inline-size: ${inlineSize}; --_intrinsic-width-adjustment: ${this.optionSize ? '0px' : 'var(--_clearable-width-adjustment, 0px)'}">
            ${
              hasSelection
                ? html`<span part="selected"><slot name="selected-content"></slot></span>`
                : this.placeholder || '\u00a0'
            }
          </span>
          <span class="status" aria-hidden="true">
            <sl-icon name="chevron-down"></sl-icon>
          </span>
        </button>
        ${repeat(
          items,
          item => item,
          item => {
            if (item instanceof OptionGroup) {
              const options = Array.from(item.children).filter(
                (child): child is Option<T> => child instanceof Option
              );

              return html`
                <optgroup>
                  ${item.label ? html`<legend>${item.label}</legend>` : nothing}
                  ${repeat(options, option => option, renderOption)}
                </optgroup>
              `;
            } else if (item instanceof Option) {
              return renderOption(item);
            } else {
              return html`<hr />`;
            }
          }
        )}
      </select>
    `;
  }

  #renderSelectedContent(): void {
    // The native select renders the selected content via a slot in its own shadow root.
    const parent = this.#native ? this : this.button;

    if (!parent) {
      return;
    }

    // Avoid unnecessary DOM work if the selected option hasn't changed
    if (this.#lastRenderedOption === this.selectedOption) {
      return;
    }

    let container =
      this.#selectedContentContainer ??
      parent.querySelector<HTMLElement>(':scope > [slot="selected-content"]') ??
      undefined;

    if (!this.selectedOption) {
      // No selected option: remove any existing selected-content container
      if (container && container.parentNode === parent) {
        container.remove();
      }

      this.#selectedContentContainer = undefined;
      this.#lastRenderedOption = null;

      return;
    }

    // The option has to render first, so its slotted content can be cloned
    if (!this.selectedOption.hasUpdated) {
      const option = this.selectedOption;

      void option.updateComplete.then(() => {
        if (option === this.selectedOption) {
          this.#renderSelectedContent();
        }
      });

      return;
    }

    if (!container) {
      container = document.createElement('span');
      container.setAttribute('slot', 'selected-content');

      // Append the selected content as a child of the button (in the button's light DOM), or of the
      // host when rendering a native select.
      parent.appendChild(container);
    }

    this.#selectedContentContainer = container;

    const slotNodes = this.selectedOption.renderRoot.querySelector('slot')?.assignedNodes() ?? [];

    if (slotNodes.length) {
      const clones: Node[] = [];

      slotNodes.forEach(node => {
        const rootNode = node.getRootNode();
        const scopedImportNode = (rootNode as Partial<Pick<Document, 'importNode'>>).importNode;
        const ownerDocument = node.ownerDocument ?? document;

        // Use a scoped importNode() implementation when available so cloned custom
        // elements are upgraded; otherwise fall back to the owner document for
        // non-document roots such as DocumentFragment.
        const clone =
          typeof scopedImportNode === 'function'
            ? scopedImportNode.call(rootNode, node, true)
            : ownerDocument.importNode(node, true);

        clones.push(clone);
      });

      container.replaceChildren(...clones);
    } else {
      container.textContent = this.selectedOption.textContent?.trim() || '';
    }

    this.#lastRenderedOption = this.selectedOption;

    // The native select slots the container into its button after rendering
    if (this.#native) {
      this.requestUpdate();
    }
  }

  #onSelectedOptionContentChange(records?: MutationRecord[]): void {
    if (!this.selectedOption) {
      return;
    }

    const selectedOptionValue = this.selectedOption.value;
    if (selectedOptionValue !== this.value) {
      this.value = selectedOptionValue;
      this.#updateValueAndValidity();
    }

    const hasSelectedContentChange =
      !records ||
      records.some(record => record.type !== 'attributes' || record.attributeName !== 'value');
    if (!hasSelectedContentChange) {
      return;
    }

    this.#lastRenderedOption = undefined;
    this.#renderSelectedContent();
    this.#scheduleLargestOptionWidthCalculation();
  }

  #onBeforetoggle({ newState }: ToggleEvent): void {
    // The listbox is only rendered by the fallback, so the button exists
    const button = this.button!;

    if (newState === 'open') {
      button.setAttribute('aria-expanded', 'true');

      // Expose the button width as a custom property instead of setting `width` inline directly.
      // This way the width can still be overridden from outside via `sl-select::part(listbox)`,
      // since an inline `width` would take precedence over the `::part()` rule.
      this.listbox!.style.setProperty(
        '--_select-listbox-width',
        `${button.getBoundingClientRect().width}px`
      );

      this.currentOption = this.selectedOption ?? this.options[0];
      this.#blurEmitted = false;
      this.#listenForOutsidePointer();
    } else {
      this.#popoverClosing = true;
      button.setAttribute('aria-expanded', 'false');
    }
  }

  #onButtonClick(): void {
    if (this.disabled) {
      return;
    } else if (!this.listbox || (!isPopoverOpen(this.listbox) && !this.#popoverClosing)) {
      this.listbox?.showPopover();
    }

    this.#popoverClosing = false;
  }

  #onButtonClear = (event: Event): void => {
    event.stopPropagation();

    this.#onClear();
    this.clearEvent.emit();
  };

  #onClear(): void {
    this.#setSelectedOption(undefined, true);
  }

  #onClearButtonClick(event: Event): void {
    event.stopPropagation();

    if (this.listbox && isPopoverOpen(this.listbox)) {
      this.#popoverClosing = true;
      this.listbox.hidePopover();
    }

    this.#onClear();
    this.clearEvent.emit();
    this.focus();

    // Listen for outside clicks to emit blur after clearing, even if popover is closed
    this.#listenForOutsidePointer();
  }

  #onClearButtonFocusin(): void {
    if (this.button) {
      this.button.clearFocused = true;
    }
  }

  #onClearButtonFocusout(): void {
    if (this.button) {
      this.button.clearFocused = false;
    }
  }

  #onClick(event: Event): void {
    // Use the composed path, since clicks inside the shadow root are retargeted to the host
    if (event.composedPath()[0] === this) {
      this.focus();
    } else if (this.#native && !event.isTrusted) {
      // The native select only reacts to real clicks; keep selecting an option with
      // `option.click()` working, the same as in the fallback.
      const option = this.options.find(o => event.composedPath().includes(o));

      if (option && !option.disabled) {
        this.#setSelectedOption(option);
      }
    }
  }

  #onNativeChange(event: Event): void {
    // The native change event does not cross the shadow boundary, but stop it anyway: the public
    // API is the `sl-change` event.
    event.stopPropagation();

    const nativeOption = this.nativeSelect?.selectedOptions[0],
      option = nativeOption ? this.#nativeOptions.get(nativeOption) : undefined;

    this.#setSelectedOption(option);
  }

  #onNativeFocusin(event: FocusEvent): void {
    // Mirror the focused native option to the slotted option, so it shows the same focus styling
    // as the custom listbox.
    const option =
      event.target instanceof HTMLOptionElement ? this.#nativeOptions.get(event.target) : undefined;

    this.options.forEach(o => o.toggleAttribute('current', o === option));
  }

  #onNativeKeydown(event: KeyboardEvent): void {
    const open = this.nativeSelect?.matches(':open');

    if (open && event.key === 'Escape') {
      // Prevents the Escape key event from bubbling up, so that pressing 'Escape' inside the select
      // does not close parent containers (such as dialogs).
      event.stopPropagation();
    } else if (!open && this.#hasClearShortcut() && ['Backspace', 'Delete'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();

      this.#onClear();
      this.clearEvent.emit();
    }
  }

  #onNativeToggle(event: ToggleEvent): void {
    if (event.newState === 'closed') {
      this.options.forEach(option => option.removeAttribute('current'));
    } else {
      this.#blurEmitted = false;
      this.#listenForOutsidePointer();
    }
  }

  #onFocusin(): void {
    this.#blurEmitted = false;
    this.#listenForOutsidePointer();
    this.focusEvent.emit();
  }

  #onFocusout(event: FocusEvent): void {
    const { relatedTarget } = event;

    // When focus moves to nothing (e.g. the document body), the related target is null
    const leavingComponent =
      !relatedTarget ||
      (relatedTarget !== this.button &&
        relatedTarget !== this.clearButton &&
        (!(relatedTarget instanceof Element) || relatedTarget.closest('sl-select') !== this));

    if (leavingComponent) {
      const listboxIsOpen = this.listbox && isPopoverOpen(this.listbox);

      // Mark as "focus leaving component" when:
      // - We're not already in the process of programmatically closing (#popoverClosing),
      // - The listbox is currently open (if open, we'll close it, which means this is initiated by user).
      if (!this.#popoverClosing && listboxIsOpen) {
        this.#focusLeavingComponent = true;
      }

      if (listboxIsOpen) {
        this.listbox!.hidePopover();
        this.#popoverClosing = true;
      }

      this.#removeOutsidePointerListener();
      this.#emitBlurAndTouch();
    }
  }

  #emitBlurAndTouch(): void {
    if (this.#blurEmitted) {
      return;
    }

    this.#blurEmitted = true;
    this.blurEvent.emit();
    this.updateState({ touched: true });
  }

  #listenForOutsidePointer(): void {
    this.#removeOutsidePointerListener();

    const abortController = new AbortController();
    this.#outsidePointer = abortController;

    window.addEventListener(
      'pointerdown',
      (event: PointerEvent): void => {
        if (event.composedPath().includes(this)) {
          return;
        }

        // Defer so focusout (triggered by clicking a focusable element) can run first
        // and remove this listener. If it does, skip here to avoid a double sl-blur.
        setTimeout(() => {
          if (!this.#outsidePointer) {
            return;
          }

          this.#emitBlurAndTouch();
          this.#removeOutsidePointerListener();
        });
      },
      { capture: true, signal: abortController.signal }
    );
  }

  #removeOutsidePointerListener(): void {
    if (!this.#outsidePointer) {
      return;
    }

    this.#outsidePointer.abort();
    this.#outsidePointer = undefined;
  }

  #onKeydown(event: KeyboardEvent): void {
    if (this.disabled) {
      event.preventDefault();
      event.stopPropagation();

      return;
    } else if (!this.listbox || !isPopoverOpen(this.listbox)) {
      if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
        this.#rovingTabindexController?.focus();
      } else if (event.key === 'Home') {
        this.#rovingTabindexController?.focusToElement(0);
      } else if (event.key === 'End') {
        this.#rovingTabindexController?.focusToElement(this.options.length - 1);
      } else {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      this.listbox?.showPopover();
    }
  }

  #onListboxClick(event: Event & { target: HTMLElement }): void {
    const option = event.target?.closest<Option<T>>('sl-option');

    if (option) {
      this.#setSelectedOption(option);
      // Programmatically closing, not because user moved focus away
      this.#popoverClosing = true;
      this.listbox?.hidePopover();
    }
  }

  /**
   * Mousedown on the listbox surface (including scrollbar area) can move focus away from the
   * trigger button, which fires `focusout` on `<sl-select>` and closes the popover.
   *
   * We intentionally use `mousedown` (not `pointerdown`) to keep this fix scoped to the
   * mouse-triggered focus-transfer path that causes the regression.
   */
  #onListboxMousedown(event: MouseEvent): void {
    if (event.button !== 0 || !this.listbox || event.target !== this.listbox) {
      return;
    }

    // Prevent focus from moving off the trigger when interacting with the listbox surface.
    // We only do this when the mousedown targets the listbox itself to avoid suppressing
    // default pointer behavior for option interactions.
    event.preventDefault();
  }

  #onListboxKeydown(event: KeyboardEvent): void {
    if (event.target instanceof Option && [' ', 'Enter'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();

      this.#setSelectedOption(event.target);
      // Programmatically closing, not because user moved focus away
      this.#popoverClosing = true;
      this.listbox?.hidePopover();
    } else if (event.key === 'Escape') {
      // Prevents the Escape key event from bubbling up, so that pressing 'Escape' inside the select
      // does not close parent containers (such as dialogs).
      event.stopPropagation();
    }
  }

  #onSlotchange(): void {
    this.listbox?.applyFlattenedOptionAccessibility(this.options);

    this.#onOptionsChange();
  }

  #onOptionsChange(): void {
    this.#verifyRegisteredListboxElements();

    // An option without a value uses its text as value, which is only available after it rendered
    const pending = this.options.filter(option => !option.hasUpdated);
    if (this.#native && pending.length) {
      void Promise.all(pending.map(option => option.updateComplete)).then(() =>
        this.#onOptionsChange()
      );

      return;
    }

    if (this.#native) {
      if (this.querySelector(':scope > sl-option-group')) {
        console.warn(
          'sl-select cannot render an sl-option-group that is added after the select was first connected, in browsers that support customizable selects. Render the groups before adding the select to the DOM.'
        );
      }

      // Render the (possibly changed) set of options
      this.requestUpdate();
    }

    if (this.value !== undefined && this.value !== null) {
      this.#setSelectedOption(
        this.options.find(option => option.value === this.value),
        false
      );
    } else {
      const selected = this.options.find(option => option.selected);

      this.#setSelectedOption(selected, false);
    }

    this.optionGroups?.forEach(group => {
      group.classList.remove('bottom-divider');

      if (group.nextElementSibling?.nodeName === 'SL-OPTION') {
        group.classList.add('bottom-divider');
      }
    });

    // Calculate the width of the widest option text and pass it to the button
    this.#calculateLargestOptionWidth();
  }

  #onToggle(event: ToggleEvent): void {
    if (event.newState === 'open') {
      this.#rovingTabindexController?.focus();
    } else if (event.newState === 'closed') {
      // Only restore focus to the button if the popover was closed by selecting an option,
      // not when focus was moved away intentionally (e.g. by clicking outside or tabbing away)
      if (!this.#focusLeavingComponent) {
        this.focus();
      }

      this.#popoverClosing = false;
      this.#focusLeavingComponent = false;
    }
  }

  #calculateLargestOptionWidth(): void {
    if (!this.button && !this.nativeSelect) {
      return;
    }

    // If some options contain HTML, then we cannot calculate the width accurately
    const notAllOptionsAreTextOnly = this.options.some(option => !!option.children.length);
    if (notAllOptionsAreTextOnly) {
      return;
    }

    // Set up cached elements for efficient text width measurement
    const measureElement = this.#setupMeasureElement();

    let maxWidth = 0;

    // Get all options (including those in option groups)
    this.options.forEach(option => {
      const textContent = option.textContent?.trim() || '';
      if (textContent) {
        measureElement.textContent = textContent;

        /**
         * Add extra space for the icon and gap in the option: - icon width: 16px, --sl-icon-size:
         * var(--sl-size-200) in icon.scss - gap: 8px, gap: var(--sl-size-100) in option.scss
         */
        const totalWidth = measureElement.getBoundingClientRect().width + 16 + 8;
        maxWidth = Math.max(maxWidth, totalWidth);
      }
    });

    // Also consider the placeholder text (without icon/gap)
    if (this.placeholder) {
      measureElement.textContent = this.placeholder;
      maxWidth = Math.max(maxWidth, measureElement.getBoundingClientRect().width);
    }

    // Clean up measure element
    document.body.removeChild(measureElement);

    // Pass the largest width to the button
    if (this.button) {
      this.button.optionSize = maxWidth;
    } else {
      this.optionSize = maxWidth;
    }
  }

  #getExplicitLabelState(): {
    ariaLabel: string;
    explicitLabelledBy: string;
    explicitLabelledByElements: Element[];
    hasExplicitLabel: boolean;
  } {
    const hostAriaLabel = this.getAttribute('aria-label')?.trim() || '',
      hostAriaLabelledBy = this.getAttribute('aria-labelledby')?.trim() || '',
      buttonAriaLabel = this.button?.getAttribute('aria-label')?.trim() || '',
      buttonAriaLabelledBy = this.button?.getAttribute('aria-labelledby')?.trim() || '',
      ariaLabel = hostAriaLabel || buttonAriaLabel,
      explicitLabelledBy = hostAriaLabelledBy || buttonAriaLabelledBy,
      explicitLabelledByElements = this.#resolveLabelledByElements(explicitLabelledBy),
      hasExplicitLabel = Boolean(ariaLabel) || Boolean(explicitLabelledBy);

    return { ariaLabel, explicitLabelledBy, explicitLabelledByElements, hasExplicitLabel };
  }

  #setupMeasureElement(): HTMLElement {
    const measureElement = document.createElement('span');
    measureElement.style.visibility = 'hidden';
    measureElement.style.position = 'absolute';
    measureElement.style.whiteSpace = 'nowrap';

    document.body.appendChild(measureElement);

    const buttonComputedStyle = getComputedStyle((this.button ?? this.nativeSelect)!);

    measureElement.style.font = buttonComputedStyle.font;
    measureElement.style.fontFamily = buttonComputedStyle.fontFamily;
    measureElement.style.fontSize = buttonComputedStyle.fontSize;
    measureElement.style.fontWeight = buttonComputedStyle.fontWeight;

    return measureElement;
  }

  #syncListboxLabeling(): void {
    if (!this.listbox || !this.button) {
      return;
    }

    const button = this.button;

    /**
     * Disconnect first so this observer does not run twice. Setting these ARIA properties updates
     * DOM attributes, which would trigger this observer again.
     */
    this.#buttonAriaObserver.disconnect();

    try {
      const labels = Array.from(this.elementInternals.labels) as Element[],
        { ariaLabel, explicitLabelledBy, explicitLabelledByElements, hasExplicitLabel } =
          this.#getExplicitLabelState();

      if (!hasExplicitLabel && labels.length) {
        this.listbox.removeAttribute('aria-label');
        button.ariaLabelledByElements = labels;
        this.listbox.ariaLabelledByElements = labels;
      } else if (explicitLabelledBy) {
        // Use element references so labeling works across the shadow DOM boundary.
        this.listbox.removeAttribute('aria-label');
        button.ariaLabelledByElements = explicitLabelledByElements;
        this.listbox.ariaLabelledByElements = explicitLabelledByElements;

        // Keep explicit aria-labelledby text when ids do not resolve in this root.
        if (!explicitLabelledByElements.length) {
          button.setAttribute('aria-labelledby', explicitLabelledBy);
          this.listbox.setAttribute('aria-labelledby', explicitLabelledBy);
        }
      } else if (ariaLabel) {
        // Clear any old fallback references and mirror explicit aria-label to listbox.
        button.ariaLabelledByElements = [];
        this.listbox.ariaLabel = ariaLabel;
        this.listbox.ariaLabelledByElements = [];
      } else {
        button.ariaLabelledByElements = [];
        this.listbox.removeAttribute('aria-label');
        this.listbox.ariaLabelledByElements = [];
      }
    } finally {
      // Reconnect to observe future attribute changes on the button.
      if (this.isConnected) {
        this.#buttonAriaObserver.observe(button, this.#buttonAriaObserverOptions);
      }
    }
  }

  /** Returns a flattened array of all options (also the options in groups). */
  #getAllOptions(root: Element): Array<Option<T>> | Option<T> {
    if (root instanceof Option) {
      return root as Option<T>;
    } else if (root instanceof OptionGroup) {
      return Array.from(root.children).flatMap(child => this.#getAllOptions(child));
    } else {
      return [];
    }
  }

  /** Whether the mutation changes which options are rendered, or how. */
  #isOptionsMutation(record: MutationRecord): boolean {
    const target = record.target;

    // Ignore changes to the selected content, which is a clone of the selected option
    if (this.#selectedContentContainer?.contains(target)) {
      return false;
    } else if (record.type === 'attributes') {
      return target instanceof Option;
    } else if (target === this) {
      // Ignore adding or removing the selected content container itself
      return [...record.addedNodes, ...record.removedNodes].some(
        node => node !== this.#selectedContentContainer && node instanceof Element
      );
    } else {
      return target instanceof OptionGroup;
    }
  }

  /** Synchronizes the native select with the state of this component after rendering. */
  #syncNativeSelect(): void {
    const select = this.nativeSelect;
    if (!select) {
      return;
    }

    // Slot every option into its native counterpart; they are rendered in the same order.
    const nativeOptions = Array.from(select.querySelectorAll<HTMLOptionElement>('option'));
    this.options.forEach((option, index) => {
      const nativeOption = nativeOptions[index];
      if (!nativeOption) {
        return;
      }

      this.#nativeOptions.set(nativeOption, option);

      // The native <option> provides the semantics, so the slotted option must not be another
      // option. Set this after the option has connected, since it sets its role then.
      option.setAttribute('role', 'none');

      const slot = nativeOption.querySelector('slot')!;
      if (slot.assignedNodes()[0] !== option) {
        slot.assign(option);
      }

      if (option === this.selectedOption && !nativeOption.selected) {
        nativeOption.selected = true;
      }
    });

    if (!this.selectedOption) {
      // Without a selection, the browser selects the first option whenever options change
      select.selectedIndex = -1;
    }

    const selectedContent = select.querySelector<HTMLSlotElement>('slot[name="selected-content"]');
    if (selectedContent && this.#selectedContentContainer) {
      selectedContent.assign(this.#selectedContentContainer);
    }
  }

  #syncNativeLabeling(): void {
    const select = this.nativeSelect;
    if (!select) {
      return;
    }

    const {
        'aria-describedby': describedBy,
        'aria-label': label,
        'aria-labelledby': labelledBy
      } = this.#ariaAttributes,
      labels = Array.from(this.elementInternals.labels) as Element[];

    // Use element references, so the labels resolve across the shadow DOM boundary
    const describedByElements = this.#resolveLabelledByElements(describedBy);
    select.ariaDescribedByElements = describedByElements.length ? describedByElements : null;

    if (labelledBy) {
      select.ariaLabelledByElements = this.#resolveLabelledByElements(labelledBy);
    } else if (!label && labels.length) {
      select.ariaLabelledByElements = labels;
    } else {
      select.ariaLabelledByElements = null;
    }

    if (label) {
      select.setAttribute('aria-label', label);
    } else {
      select.removeAttribute('aria-label');
    }
  }

  #updateButton(changes: PropertyValues<this>, button: SelectButton): void {
    if (changes.has('clearable')) {
      button.clearable = this.clearable;
    }

    if (changes.has('disabled')) {
      button.disabled = this.disabled;
      button.tabIndex = this.disabled ? -1 : 0;
    }

    if (changes.has('fill')) {
      button.fill = this.fill;
    }

    if (changes.has('placeholder')) {
      button.placeholder = this.placeholder;
    }

    if (changes.has('required')) {
      button.required = this.required;
    }

    if (changes.has('shape')) {
      button.shape = this.shape;
    }

    if (changes.has('showValid')) {
      button.showValid = this.showValid;
    }

    if (changes.has('showValidity')) {
      button.showValidity = this.showValidity;
    }

    if (changes.has('size')) {
      button.size = this.size;
    }
  }

  #setSelectedOption(option?: Option<T>, emitEvent = true): void {
    if (this.selectedOption) {
      this.selectedOption.selected = false;

      if (!this.#native) {
        this.selectedOption.setAttribute('aria-selected', 'false');
      }
    }

    this.selectedOption = option;

    if (this.selectedOption) {
      this.selectedOption.selected = true;

      // The native <option> exposes the selected state itself
      if (!this.#native) {
        this.selectedOption.setAttribute('aria-selected', 'true');
      }
    }
    this.#observeSelectedOptionContent();

    if (this.button) {
      this.button.selected = this.selectedOption;
    }
    this.value = this.selectedOption?.value;

    // Update the selected content in the light DOM
    this.#renderSelectedContent();

    if (emitEvent) {
      this.changeEvent.emit(this.value);
      this.updateState({ dirty: true });
    }

    this.#updateValueAndValidity();
    this.#updateAriaKeyShortcuts();
  }

  #observeSelectedOptionContent(): void {
    this.#selectedOptionObserver.disconnect();

    if (!this.selectedOption) {
      return;
    }

    this.#selectedOptionObserver.observe(this.selectedOption, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value']
    });
  }

  #resolveLabelledByElements(ariaLabelledBy?: string): Element[] {
    if (!ariaLabelledBy) {
      return [];
    }

    const root = this.getRootNode() as Document | ShadowRoot;

    return ariaLabelledBy
      .split(/\s+/)
      .map((id: string) => id.trim())
      .filter(Boolean)
      .map((id: string) => root.querySelector<Element>(`#${CSS.escape(id)}`))
      .filter((element: Element | null): element is Element => element !== null);
  }

  #scheduleLargestOptionWidthCalculation(): void {
    if (this.#widthCalculationFrame !== undefined) {
      return;
    }

    this.#widthCalculationFrame = requestAnimationFrame(() => {
      this.#widthCalculationFrame = undefined;
      this.#calculateLargestOptionWidth();
    });
  }

  #hasClearShortcut(): boolean {
    return !!this.clearable && !this.disabled && !!this.selectedOption;
  }

  #updateAriaKeyShortcuts(): void {
    // The native select renders the attribute in its template
    if (!this.button) {
      return;
    } else if (this.#hasClearShortcut()) {
      this.button.setAttribute('aria-keyshortcuts', 'Delete Backspace');
    } else {
      this.button.removeAttribute('aria-keyshortcuts');
    }
  }

  #updateValueAndValidity(): void {
    this.elementInternals.setFormValue(this.nativeFormValue);

    if (!this.validity.customError) {
      this.elementInternals.setValidity(
        { valueMissing: this.required && !this.selectedOption },
        msg('Please choose an option from the list.', { id: 'sl.select.validation.valueMissing' })
      );
    }

    this.updateValidity();
  }

  #verifyRegisteredListboxElements(): void {
    const option = this.querySelector('sl-option');

    if (option && !(option instanceof Option)) {
      console.warn(
        'sl-option elements must be registered as custom elements via the @sl-design-system/listbox package'
      );
    }
  }
}
