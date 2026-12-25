import {
  FocusGroup,
  type FocusGroupItemCollection,
  supportsFocusGroup
} from '@microsoft/focusgroup-polyfill';
import { Button } from '@sl-design-system/button';
import { Menu, MenuButton } from '@sl-design-system/menu';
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
 * The keyboard navigation is handled by the browser using the `focusgroup` attribute, or by
 * `@microsoft/focusgroup-polyfill` in browsers that do not support it.
 *
 * @csspart group - The wrapper element around the controls.
 *
 * @slot default - The buttons, toggle buttons and menu buttons in the group.
 */
export class ToolBarGroup extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Polyfills `focusgroup`; only set in browsers that do not support it. */
  #focusGroup?: FocusGroup;

  /** The button that last had focus, so `focus()` can return to it. */
  #lastFocused?: HTMLElement;

  /** Observe changes to the controls, also when that is done programmatically. */
  #mutationObserver = new MutationObserver(() => void this.#updateFocusGroup());

  /** Whether the browser supports the `focusgroup` attribute. */
  #supportsFocusGroup = supportsFocusGroup();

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
      attributeFilter: ['disabled', 'pressed'],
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

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('selects')) {
      void this.#updateFocusGroup();
    }
  }

  override render(): TemplateResult {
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
    const buttons = this.#getButtons(),
      start =
        this.selects === 'single'
          ? this.#getPressedButton()
          : buttons.find(button => button === this.#lastFocused);

    (start ?? buttons[0])?.focus(options);
  }

  #onFocusin(event: Event): void {
    this.#lastFocused = this.#getButtons().find(button => event.composedPath().includes(button));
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
    void this.#updateFocusGroup();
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

  /**
   * The polyfill can also find the items itself, but it would find every button twice: the custom
   * element and the `<button>` inside it. It also keeps a reference to every group it has seen.
   */
  #createItemCollection(): FocusGroupItemCollection {
    let items: HTMLElement[] = [];

    const contains = (element: Element): boolean => items.includes(element as HTMLElement),
      getPressedButton = (): HTMLElement | null => this.#getPressedButton() ?? null;

    return {
      contains,
      decorate: () => (items = this.#getButtons()),
      first: () => items.at(0) ?? null,
      items: () => items.map(element => ({ element })),
      last: () => items.at(-1) ?? null,
      next: current => items[items.indexOf(current) + 1] ?? null,
      previous: current => items[items.indexOf(current) - 1] ?? null,
      get start() {
        return getPressedButton();
      }
    };
  }

  /** Returns the element inside the control that receives the focus. */
  #getButton(control: HTMLElement): HTMLElement | null {
    if (control instanceof MenuButton) {
      return control.button?.button;
    } else if (control instanceof Button || control instanceof ToggleButton) {
      return control.button;
    }

    return control;
  }

  #getButtons(): HTMLElement[] {
    return this.controls
      .filter(el => !el.hasAttribute('disabled'))
      .map(el => this.#getButton(el))
      .filter(el => el !== null);
  }

  /** Returns the button where a `single` group starts. */
  #getPressedButton(): HTMLElement | undefined {
    if (this.selects !== 'single') {
      return undefined;
    }

    return this.controls
      .filter(el => el instanceof ToggleButton)
      .find(el => el.pressed && !el.disabled)?.button;
  }

  async #updateFocusGroup(): Promise<void> {
    await this.updateComplete;

    // Wait until the buttons inside the controls are rendered.
    await Promise.all(
      this.controls.map(async el => {
        await (el as Partial<LitElement>).updateComplete;

        if (el instanceof MenuButton) {
          await el.button.updateComplete;
        }
      })
    );

    if (this.#supportsFocusGroup) {
      const pressed = this.#getPressedButton();

      this.#getButtons().forEach(el => el.toggleAttribute('focusgroupstart', el === pressed));

      return;
    }

    // A `single` group does not remember the last focused control, since it always starts at the
    // pressed toggle button.
    const definition = {
      axis: 'inline',
      behavior: 'toolbar',
      memory: this.selects !== 'single',
      wrap: true
    } as const;

    if (this.#focusGroup) {
      this.#focusGroup.update({ definition });
    } else {
      this.#focusGroup = new FocusGroup(
        this.renderRoot.querySelector<HTMLElement>('[part="group"]')!,
        this.#createItemCollection(),
        { definition }
      );
    }
  }
}
