import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Announcer } from '@sl-design-system/announcer';
import { Button } from '@sl-design-system/button';
import { ButtonBar } from '@sl-design-system/button-bar';
import { Icon } from '@sl-design-system/icon';
import {
  type EventEmitter,
  EventsController,
  type MediaChangeEvent,
  MediaController,
  event
} from '@sl-design-system/shared';
import { type SlCancelEvent } from '@sl-design-system/shared/events.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './dialog.css' with { type: 'css' };

declare global {
  interface GlobalEventHandlersEventMap {
    command: Event; // Workaround for older TypeScript versions
    'sl-close': SlCloseEvent;
    'sl-dialog-toggle': SlDialogToggleEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-dialog': Dialog;
  }
}

export type SlCloseEvent = CustomEvent<void>;

/**
 * Emitted when the dialog opens or closes. The event is composed, so it reaches the document from
 * inside a shadow root; `detail.dialog` is the native dialog element, which is in the top layer
 * while the dialog is open.
 */
export type SlDialogToggleEvent = CustomEvent<{ dialog: HTMLDialogElement; open: boolean }>;

/**
 * A dialog component for displaying modal UI.
 *
 * @csspart dialog - The dialog element
 * @csspart header - The dialog header
 * @csspart titles - The container for the title
 * @csspart body - The body of the dialog
 * @csspart footer - The dialog footer
 * @csspart footer-bar - The button bar in the footer
 * @slot header - Header content for the dialog
 * @slot title - The title of the dialog
 * @slot footer - Footer content for the dialog
 * @slot primary-actions - Area where action buttons are placed
 * @slot secondary-actions - Area where secondary action buttons are placed
 */
@localized()
export class Dialog extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-announcer': Announcer,
      'sl-button': Button,
      'sl-button-bar': ButtonBar,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    click: this.#onClick,
    command: this.#onCommand,
    keydown: this.#onKeydown
  });

  /** Abort controller for the leave animation listener. */
  #leaveAnimationAbort?: AbortController;

  /** Responsive behavior utility. */
  #media = new MediaController(this, { onChange: event => this.#onMediaChange(event) });

  /** Observe size changes to the dialog. */
  #observer = new ResizeObserver(() => this.#onScroll());

  /** Whether the dialog was shown and that has not been followed by a handled close yet. */
  #shown = false;

  /** The open states still to be announced with a toggle event; the first one is being emitted. */
  #toggles: boolean[] = [];

  /** @internal */
  @query('[part="body"]') body?: HTMLElement;

  /**
   * @internal Emits when the dialog has been cancelled. This happens when the
   * user closes the dialog using the escape key or clicks on the backdrop.
   */
  @event({ name: 'sl-cancel' }) cancelEvent!: EventEmitter<SlCancelEvent>;

  /**
   * Determines whether a close button should be shown in the top right corner.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'close-button' }) closeButton?: boolean;

  /** @internal Emits when the dialog has been closed. */
  @event({ name: 'sl-close' }) closeEvent!: EventEmitter<SlCloseEvent>;

  /** @internal */
  @query('dialog') dialog?: HTMLDialogElement;

  /**
   * The role for the dialog element.
   *
   * @default 'dialog'
   */
  @property({ attribute: 'dialog-role' }) dialogRole: 'dialog' | 'alertdialog' = 'dialog';

  /** Emits when the dialog opens or closes. */
  @event({ name: 'sl-dialog-toggle' }) dialogToggleEvent!: EventEmitter<SlDialogToggleEvent>;

  /**
   * Disables the body scale and translate animation on mobile. The dialog itself still animates and
   * scrolling remains disabled while it is open.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'disable-body-animation' }) disableBodyAnimation = false;

  /**
   * Disables the ability to cancel the dialog by pressing the Escape key or clicking on the
   * backdrop. We recommend setting this to true when the dialog contains a form that must be
   * submitted or cancelled, to prevent accidental closing when clicking on the backdrop.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'disable-cancel' }) disableCancel?: boolean;

  override connectedCallback(): void {
    super.connectedCallback();

    this.inert = true;
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();
    this.#leaveAnimationAbort?.abort();

    if (this.dialog?.open) {
      // Remove dialog classes and restore scrolling only when this dialog is currently open
      document.documentElement.classList.remove('sl-dialog-enter', 'sl-dialog-leave');
      document.documentElement.style.overflow = '';
    }

    super.disconnectedCallback();
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (
      changes.has('disableBodyAnimation') &&
      this.dialog?.open &&
      !this.dialog.classList.contains('closing')
    ) {
      this.#leaveAnimationAbort?.abort();
      document.documentElement.classList.remove('sl-dialog-leave');
      document.documentElement.classList.toggle('sl-dialog-enter', !this.disableBodyAnimation);
    }

    this.#updatePrimaryButtons();
  }

  override render(): TemplateResult {
    return html`
      <dialog
        @click=${this.#onBackdropClick}
        @close=${this.#onClose}
        aria-labelledby="title"
        role=${ifDefined(this.dialogRole === 'dialog' ? undefined : this.dialogRole)}
        part="dialog">
        <div part="header">${this.renderHeader()}</div>
        <div @scroll=${this.#onScroll} part="body">${this.renderBody()}</div>
        ${this.#media.mobile ? nothing : html`<div part="footer">${this.renderFooter()}</div>`}
        <sl-announcer></sl-announcer>
      </dialog>
    `;
  }

  /**
   * Override this method to customize the header of the dialog. If you only want to customize the
   * title, you can use the `title` argument and call `super.renderHeader('My title')` to render the
   * default header.
   *
   * Beware when customizing the header: the `<dialog>` element is labelled by the element with ID
   * `title`. If you override this method, make sure to include an element with ID `title` in the
   * header.
   *
   * Only use this when extending the `Dialog` class. If you are using the `<sl-dialog>` custom
   * element, use the slots.
   */
  renderHeader(title: string = ''): TemplateResult {
    return html`
      <slot name="header">
        <div part="titles">
          <slot name="title" id="title">
            <h1>${title}</h1>
          </slot>
          ${
            this.#media.mobile
              ? html`
                  <slot @slotchange=${this.#updatePrimaryButtons} name="primary-actions">
                    ${this.renderPrimaryActions()}
                  </slot>
                `
              : nothing
          }
        </div>
        ${
          this.closeButton
            ? html`
                <sl-button
                  @click=${this.#onCloseClick}
                  aria-label=${msg('Close', { id: 'sl.common.close' })}
                  class="sl-close"
                  fill="ghost"
                  variant="default">
                  <sl-icon name="xmark"></sl-icon>
                </sl-button>
              `
            : nothing
        }
      </slot>
    `;
  }

  /**
   * Override this method to customize the body of the dialog.
   *
   * Only use this when extending the `Dialog` class. If you are using the `<sl-dialog>` custom
   * element, use the slots.
   */
  renderBody(): TemplateResult {
    return html`
      <slot></slot>
      ${
        this.#media.mobile
          ? html`
              <sl-button-bar part="footer-bar">
                <slot name="secondary-actions">${this.renderSecondaryActions()}</slot>
              </sl-button-bar>
            `
          : nothing
      }
    `;
  }

  /**
   * Override this method to customize the footer of the dialog. If you only want to add action
   * buttons, see the `renderActions` method.
   *
   * Only use this when extending the `Dialog` class. If you are using the `<sl-dialog>` custom
   * element, use the slots.
   */
  renderFooter(): TemplateResult {
    return html`
      <slot name="footer">
        <sl-button-bar align="end" part="footer-bar">
          ${this.#media.mobile ? nothing : this.renderActions()}
        </sl-button-bar>
      </slot>
    `;
  }

  /**
   * Override this method to customize the actions in the footer of the dialog.
   *
   * Only use this when extending the `Dialog` class. If you are using the `<sl-dialog>` custom
   * element, use the slots.
   */
  renderActions(): TemplateResult | typeof nothing {
    return html`
      <slot name="secondary-actions">${this.renderSecondaryActions()}</slot>
      <slot @slotchange=${this.#updatePrimaryButtons} name="primary-actions">
        ${this.renderPrimaryActions()}
      </slot>
    `;
  }

  /**
   * Override this method to customize the primary actions in the footer of the dialog.
   *
   * Only use this when extending the `Dialog` class. If you are using the `<sl-dialog>` custom
   * element, use the slots.
   */
  renderPrimaryActions(): TemplateResult | typeof nothing {
    return nothing;
  }

  /**
   * Override this method to customize the secondary actions in the footer of the dialog.
   *
   * Only use this when extending the `Dialog` class. If you are using the `<sl-dialog>` custom
   * element, use the slots.
   */
  renderSecondaryActions(): TemplateResult | typeof nothing {
    return nothing;
  }

  /** Show the dialog as a modal, in the top layer, with a backdrop. */
  showModal(): void {
    if (this.dialog?.open) {
      return;
    }

    this.#updateDocumentElement(true);

    // Observe size changes to the dialog and body
    this.#observer.observe(this.dialog!);
    this.#observer.observe(this.body!);

    // The previous close may still be waiting for its animations; make sure `close()` works again
    this.dialog?.classList.remove('closing');

    this.inert = false;
    this.dialog?.showModal();
    this.#shown = true;

    this.#emitToggle(true);

    // Workaround for broken focus behavior when using <slot> inside <dialog>
    // See https://github.com/whatwg/html/issues/9245
    requestAnimationFrame(() => {
      const focusable = this.querySelector<HTMLElement>(
        '[autofocus], [tabindex]:not([tabindex="-1"])'
      );

      if (focusable && this.shadowRoot?.activeElement !== focusable) {
        focusable.focus();
      }
    });
  }

  /**
   * Close the dialog.
   *
   * @param returnValue - Optional value to set as the dialog's return value.
   */
  close(returnValue?: string): void {
    if (!this.dialog?.open || this.dialog.classList.contains('closing')) {
      return;
    }

    this.#observer.disconnect();
    this.#updateDocumentElement(false);

    if (CSS.supports('overlay', 'auto')) {
      this.dialog.close(returnValue);
    } else {
      // Without overlay support (Safari/Firefox), trigger the exit transition
      // while the dialog is still in the top layer.
      // Start the body animation at the same time so both run in parallel.

      this.dialog.classList.add('closing');

      requestAnimationFrame(() => {
        void Promise.allSettled(
          this.dialog?.getAnimations()?.map(animation => animation.finished) ?? []
        ).then(() => {
          this.dialog?.close(returnValue);
        });
      });
    }
  }

  /**
   * Request the dialog to close. This will fire a `cancel` event on the `<dialog>`, which can be
   * prevented. If not prevented, the dialog will close.
   *
   * @param returnValue - Optional value to set as the dialog's return value.
   */
  requestClose(returnValue?: string): void {
    this.dialog?.requestClose(returnValue);
  }

  #onBackdropClick(event: MouseEvent): void {
    if (this.dialog !== event.composedPath()[0]) {
      return;
    }

    const rect = this.dialog.getBoundingClientRect();

    // Check if the user clicked on the backdrop
    if (
      !this.disableCancel &&
      (event.clientY < rect.top ||
        event.clientY > rect.bottom ||
        event.clientX < rect.left ||
        event.clientX > rect.right)
    ) {
      event.preventDefault();
      event.stopPropagation();

      this.cancelEvent.emit();
      this.close();
    }
  }

  #onClick(event: MouseEvent): void {
    const button = event.composedPath().find((el): el is Button => el instanceof Button);

    if (button?.hasAttribute('sl-dialog-close')) {
      this.close();
    }
  }

  #onCommand(event: Event): void {
    const { command } = event as Event & { command: string };

    if (command === '--show-modal') {
      event.preventDefault();
      this.showModal();
    } else if (command === '--close') {
      event.preventDefault();
      this.close();
    } else if (command === '--request-close') {
      event.preventDefault();
      this.requestClose();
    }
  }

  async #onClose(): Promise<void> {
    // The native close event is queued. It is stale if the dialog has been reopened since, or if an
    // earlier event already handled the close, because the dialog was reopened and closed again.
    if (this.dialog?.open || !this.#shown) {
      return;
    }

    this.#shown = false;

    // Only needed if the dialog was closed externally (e.g. via dialog.close() directly)
    if (document.documentElement.classList.contains('sl-dialog-enter')) {
      this.#updateDocumentElement(false);
    }

    // Re-enable scrolling now that the dialog is actually closed
    document.documentElement.style.overflow = '';

    this.inert = true;

    // Start waiting for the animations before emitting; if a listener reopens the dialog, we should
    // not wait for the animations of the newly opened dialog, which may never finish.
    const finished = Promise.allSettled(
      this.dialog?.getAnimations({ subtree: true })?.map(animation => animation.finished) ?? []
    );

    // Emit after the cleanup above, so a listener can reopen the dialog without it being undone
    this.#emitToggle(false);

    // Wait until all animations have finished before emitting the close event
    await finished;

    // Remove only after animations complete — removing earlier would clear translate: 0 100%
    // while Safari's display transition is still running, causing a visible flash.
    // If the dialog has been reopened in the meantime, the class belongs to a newer close.
    if (!this.dialog?.open) {
      this.dialog?.classList.remove('closing');
    }

    this.closeEvent.emit();
  }

  #onCloseClick(event: PointerEvent & { target: HTMLElement }): void {
    event.preventDefault();
    event.stopPropagation();

    this.close();
  }

  #onMediaChange = ({ previous, current }: MediaChangeEvent): void => {
    if (!this.dialog?.open || this.disableBodyAnimation) {
      return;
    }

    if (previous === 'mobile') {
      // Leaving mobile while dialog is open
      document.documentElement.classList.remove('sl-dialog-enter');
      document.documentElement.classList.add('sl-dialog-leave');

      this.#listenForLeaveAnimationEnd();
    } else if (current === 'mobile') {
      // Entering mobile while dialog is open
      document.documentElement.classList.remove('sl-dialog-leave');
      document.documentElement.classList.add('sl-dialog-enter');
    }
  };

  #onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();

      if (this.disableCancel) {
        event.stopPropagation();
      } else {
        this.cancelEvent.emit();
        this.close();
      }
    }
  }

  #onScroll(): void {
    const { clientHeight, scrollTop, scrollHeight } = this.body!;

    // Toggle sticky header when scrolling down
    this.renderRoot.querySelector('[part="header"]')?.toggleAttribute('sticky', scrollTop > 0);

    // Toggle sticky footer when not at bottom
    this.renderRoot
      .querySelector('[part="footer"]')
      ?.toggleAttribute('sticky', scrollTop + clientHeight < scrollHeight);
  }

  /**
   * Emits the toggle event. When a listener opens or closes the dialog, the next event waits until
   * the current one has reached all listeners, so they all see the events in the same order.
   */
  #emitToggle(open: boolean): void {
    this.#toggles.push(open);

    if (this.#toggles.length > 1) {
      return;
    }

    while (this.#toggles.length) {
      this.dialogToggleEvent.emit({ dialog: this.dialog!, open: this.#toggles[0] });
      this.#toggles.shift();
    }
  }

  #listenForLeaveAnimationEnd(): void {
    this.#leaveAnimationAbort?.abort();

    // The leave animation only plays when prefers-reduced-motion is not set;
    // if reduced motion is preferred, remove the class immediately.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.remove('sl-dialog-leave');
      return;
    }

    const controller = new AbortController();

    this.#leaveAnimationAbort = controller;

    const onLeaveAnimation = (event: AnimationEvent): void => {
      if (event.animationName === 'sl-dialog-leave') {
        document.documentElement.classList.remove('sl-dialog-leave');
        controller.abort();
      }
    };

    document.body.addEventListener('animationend', onLeaveAnimation, { signal: controller.signal });
    document.body.addEventListener('animationcancel', onLeaveAnimation, {
      signal: controller.signal
    });
  }

  #updateDocumentElement(opening?: boolean): void {
    if (opening) {
      // Add class to `<html>` for styling purposes
      document.documentElement.classList.remove('sl-dialog-leave');
      document.documentElement.classList.toggle('sl-dialog-enter', !this.disableBodyAnimation);

      // Disable scrolling while the dialog is open
      document.documentElement.style.overflow = 'hidden';
    } else {
      const wasAnimated = document.documentElement.classList.contains('sl-dialog-enter');

      // Remove dialog classes
      document.documentElement.classList.remove('sl-dialog-enter', 'sl-dialog-leave');

      // Only play the leave animation on mobile, where the body was scaled
      if (wasAnimated && this.#media.mobile && !this.disableBodyAnimation) {
        document.documentElement.classList.add('sl-dialog-leave');

        this.#listenForLeaveAnimationEnd();
      }
    }
  }

  #updatePrimaryButtons(): void {
    const buttons =
      this.renderRoot
        .querySelector<HTMLSlotElement>('slot[name="primary-actions"]')
        ?.assignedElements({
          flatten: true
        }) ?? [];

    if (buttons.length > 1) {
      buttons.at(0)?.setAttribute('fill', this.#media.mobile ? 'link' : 'outline');
      buttons.at(-1)?.setAttribute('fill', this.#media.mobile ? 'link' : 'solid');
    } else {
      buttons.at(0)?.setAttribute('fill', this.#media.mobile ? 'link' : 'solid');
    }
  }
}
