import { Menu, MenuButton } from '@sl-design-system/menu';
import { RovingTabindexController } from '@sl-design-system/shared';
import { type SlToggleEvent } from '@sl-design-system/shared/events.js';
import { ToggleButton } from '@sl-design-system/toggle-button';
import { type CSSResultGroup, LitElement, type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './tool-bar-group.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-tool-bar-group': ToolBarGroup;
  }
}

export type ToolBarGroupSelects = 'single' | 'multiple';

/**
 * A group of related controls inside a tool bar.
 *
 * Each group is a single tab stop: use Tab to move between the groups and the left and right arrow
 * keys to move between the controls within a group. The group is highlighted while it contains the
 * focus. When there is not enough space, the tool bar moves the group to the overflow menu as a
 * whole.
 *
 * The keyboard navigation is handled by the browser using the `focusgroup` attribute, with a
 * JavaScript fallback for browsers that do not support it.
 *
 * @csspart group - The wrapper element around the controls.
 *
 * @slot default - The buttons, toggle buttons and menu buttons in the group.
 */
export class ToolBarGroup extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** The control that last had focus, so Tab returns to it; only used by the fallback. */
  #lastFocused?: HTMLElement;

  /** Observe toggle buttons being pressed, also when that is done programmatically. */
  #mutationObserver = new MutationObserver(() => this.#updateStart());

  /** Whether the browser supports the `focusgroup` attribute. */
  #supportsFocusGroup = 'focusGroup' in HTMLElement.prototype;

  /** Manage the keyboard navigation in browsers without support for `focusgroup`. */
  #rovingTabindexController = this.#supportsFocusGroup
    ? undefined
    : new RovingTabindexController<HTMLElement>(this, {
        direction: 'horizontal',
        elements: () => this.#getFocusableElements(),
        focusInIndex: elements => this.#getStartIndex(elements),
        isFocusableElement: el => !el.hasAttribute('disabled')
      });

  /** @internal The slotted controls. */
  get controls(): HTMLElement[] {
    return (
      this.renderRoot
        .querySelector('slot')
        ?.assignedElements({ flatten: true })
        .filter(el => el instanceof HTMLElement) ?? []
    );
  }

  /**
   * Set by the tool bar when it is displayed on a dark background.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) inverted?: boolean;

  /**
   * The label of the group. It is announced by screen readers and is the heading of the group in
   * the overflow menu.
   */
  @property() label?: string;

  /**
   * Whether one or multiple toggle buttons can be pressed at the same time. When set to `single`,
   * pressing a toggle button releases the others and Tab moves the focus to the pressed button.
   */
  @property({ reflect: true }) selects?: ToolBarGroupSelects;

  override connectedCallback(): void {
    super.connectedCallback();

    this.#mutationObserver.observe(this, {
      attributes: true,
      attributeFilter: ['pressed', 'selects'],
      subtree: true
    });

    // In Chromium, a `focusgroup` around a slot stops working after it has been moved in the DOM.
    // Setting the attribute again fixes that.
    const group = this.renderRoot?.querySelector('[focusgroup]'),
      focusgroup = group?.getAttribute('focusgroup');

    if (group && focusgroup) {
      group.removeAttribute('focusgroup');
      group.setAttribute('focusgroup', focusgroup);
    }
  }

  override disconnectedCallback(): void {
    this.#mutationObserver.disconnect();

    super.disconnectedCallback();
  }

  override render(): TemplateResult {
    // A `single` group does not remember the last focused control, since it always starts at the
    // pressed toggle button.
    const focusgroup = `toolbar inline wrap${this.selects === 'single' ? ' nomemory' : ''}`;

    return html`
      <div
        @focusin=${this.#onFocusin}
        @keydown=${this.#onKeydown}
        @sl-toggle=${this.#onToggle}
        aria-label=${ifDefined(this.label)}
        focusgroup=${ifDefined(this.#supportsFocusGroup ? focusgroup : undefined)}
        part="group"
        role="group">
        <slot @slotchange=${this.#onSlotchange}></slot>
      </div>
    `;
  }

  /** Focus the control that Tab would move the focus to. */
  override focus(options?: FocusOptions): void {
    const elements = this.#getFocusableElements();

    elements[this.#getStartIndex(elements)]?.focus(options);
  }

  #onFocusin(event: Event): void {
    this.#lastFocused = this.#getFocusableElements().find(el => event.composedPath().includes(el));
  }

  #onKeydown(event: KeyboardEvent): void {
    // The items of an open menu are part of the focusgroup as well, so stop the browser from moving
    // the focus from a menu item to another control.
    if (
      ['ArrowLeft', 'ArrowRight', 'End', 'Home'].includes(event.key) &&
      event.composedPath().some(el => el instanceof Menu)
    ) {
      event.preventDefault();
    }
  }

  #onSlotchange(): void {
    this.#updateStart();
  }

  #onToggle(event: SlToggleEvent<boolean>): void {
    if (this.selects !== 'single' || !event.detail || !(event.target instanceof ToggleButton)) {
      return;
    }

    this.controls.forEach(el => {
      if (el instanceof ToggleButton && el !== event.target) {
        el.pressed = false;
      }
    });
  }

  /** Returns the elements that receive focus; for a menu button that is the button inside it. */
  #getFocusableElements(): HTMLElement[] {
    return this.controls
      .map(el => (el instanceof MenuButton ? el.button : el))
      .filter(el => el && !el.hasAttribute('disabled'));
  }

  #getStartIndex(elements: HTMLElement[]): number {
    const start =
      this.selects === 'single'
        ? elements.findIndex(el => el instanceof ToggleButton && el.pressed)
        : elements.indexOf(this.#lastFocused!);

    return Math.max(start, 0);
  }

  /** Make sure Tab moves the focus to the pressed toggle button in a `single` group. */
  #updateStart(): void {
    this.controls
      .filter(el => el instanceof ToggleButton)
      .forEach(async el => {
        await el.updateComplete;

        el.button?.toggleAttribute('focusgroupstart', this.selects === 'single' && !!el.pressed);
      });

    this.#rovingTabindexController?.clearElementCache();
  }
}
