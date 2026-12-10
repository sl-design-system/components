import { msg } from '@lit/localize';
import { type EventEmitter, EventsController, event } from '@sl-design-system/shared';
import { type SlClearEvent } from '@sl-design-system/shared/events.js';
import { TextField } from '@sl-design-system/text-field';
import { type CSSResultGroup, type TemplateResult, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import styles from './search-field.css' with { type: 'css' };

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-search': SlSearchEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-search-field': SearchField;
  }
}

export type SlSearchEvent = CustomEvent<string>;

export type SearchFieldShape = 'rect' | 'pill';

export type SearchFieldSize = 'md' | 'lg';

/**
 * Search field component.
 *
 * @customElement sl-search-field
 * @slot input - The slot for the input element
 */
export class SearchField extends TextField {
  /** @internal */
  static override styles: CSSResultGroup = [TextField.styles, styles];

  /** @internal Debounce timer for search events */
  #debounceTimer?: ReturnType<typeof setTimeout>;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, { keydown: this.#onKeyDown, input: this.#onInput });

  /** @internal Emits when the user clears the field. */
  @event({ name: 'sl-clear' }) clearEvent!: EventEmitter<SlClearEvent>;

  /** @internal Emits when the user presses enter. */
  @event({ name: 'sl-search' }) searchEvent!: EventEmitter<SlSearchEvent>;

  /** The shape of the search field. */
  @property({ reflect: true }) override shape?: SearchFieldShape;

  /** The size of the search field. */
  @property({ reflect: true }) override size?: SearchFieldSize;

  override connectedCallback(): void {
    super.connectedCallback();

    // This is a workaround, because :has is not working in Safari and Firefox with :host element as it works in Chrome
    const style = document.createElement('style');
    style.innerHTML = `
       sl-search-field:has(input:hover):not(:focus-within) {
          --_bg-opacity: var(--sl-opacity-interactive-plain-hover);
       }
      `;
    this.prepend(style);
  }

  override disconnectedCallback(): void {
    this.#clearDebounceTimer();

    super.disconnectedCallback();
  }

  override renderPrefix(): TemplateResult {
    return html`
      <slot name="prefix">
        <sl-icon name="search"></sl-icon>
      </slot>
    `;
  }

  override renderSuffix(): TemplateResult | typeof nothing {
    return this.value && !this.disabled && !this.readonly
      ? html`
          <button
            @click=${this.#onClick}
            @keydown=${this.#onClearButtonKeydown}
            aria-label=${msg('Clear text', { id: 'sl.searchField.clearText' })}>
            <sl-icon name="circle-xmark"></sl-icon>
            <sl-icon name="circle-xmark-solid"></sl-icon>
          </button>
        `
      : nothing;
  }

  /** Clears the value in the input element. */
  clear(): void {
    this.value = '';
    this.#clearDebounceTimer();
    this.searchEvent.emit('');
    this.clearEvent.emit();
  }

  #onClick(): void {
    this.#clearAndFocusInput();
  }

  #onClearButtonKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();

      this.#clearAndFocusInput();

      return;
    }

    if (event.key !== 'Enter') {
      return;
    }

    event.stopPropagation();
  }

  #onInput(): void {
    this.#startDebounceTimer();
  }

  #onKeyDown(event: KeyboardEvent): void {
    if (this.disabled) {
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();

      // Cancel debounced search and emit immediately
      this.#clearDebounceTimer();
      this.searchEvent.emit(this.value?.toString() ?? '');
    } else if (event.key === 'Escape') {
      event.preventDefault();

      this.clear();
    }
  }

  #clearAndFocusInput(): void {
    this.clear();
    this.input.focus();
  }

  #startDebounceTimer(): void {
    this.#clearDebounceTimer();

    this.#debounceTimer = setTimeout(() => {
      const value = this.value?.toString() ?? '';

      // Emit search event with current value; if empty, also emit clear event
      if (value.trim() !== '') {
        this.searchEvent.emit(value);
      } else {
        this.searchEvent.emit('');
        this.clearEvent.emit();
      }
    }, 300);
  }

  #clearDebounceTimer(): void {
    if (this.#debounceTimer !== undefined) {
      clearTimeout(this.#debounceTimer);
      this.#debounceTimer = undefined;
    }
  }
}
