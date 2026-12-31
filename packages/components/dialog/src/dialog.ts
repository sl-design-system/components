import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { ButtonBar } from '@sl-design-system/button-bar';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, EventsController, event } from '@sl-design-system/shared';
import { MediaQueryController } from '@sl-design-system/shared/controllers/media-query.js';
import { VisualViewportController } from '@sl-design-system/shared/controllers/visual-viewport.js';
import { type SlCancelEvent } from '@sl-design-system/shared/events.js';
import { getForwardedAccessibleName } from '@sl-design-system/shared/helpers/forward-aria.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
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
 * How the dialog can be dismissed by the user, like the `closedby` attribute of `<dialog>`:
 *
 * - `any`: by pressing Escape, and by clicking outside the dialog
 * - `closerequest`: by pressing Escape
 * - `none`: only by an action in the dialog
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/closedBy
 */
export type DialogClosedBy = 'any' | 'closerequest' | 'none';

/**
 * A dialog component for displaying modal UI.
 *
 * Add `sl-dialog-cancel` to a button to cancel the dialog when it is clicked, and `sl-dialog-close`
 * to close it. The value of either attribute becomes the return value of the dialog. On mobile, a
 * first primary action with `sl-dialog-cancel` is shown as an icon-only ✕ button at the start of
 * the header.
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
export class Dialog extends ScopedElementsMixin(ElementInternalsMixin(LitElement)) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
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
    command: this.#onCommand
  });

  /** Responsive behavior utility; sets the `mobile`, `tablet`, `desktop` or `digiboard` state. */
  #media = new MediaQueryController(this, this.elementInternals);

  /** Observe size changes to the dialog. */
  #observer = new ResizeObserver(() => this.#onScroll());

  /** Counts changes of the primary actions, so only the latest one sets the cancel button. */
  #primaryActionsChanges = 0;

  /**
   * Observe the attributes and text of the primary actions that the ✕ depends on; those changes do
   * not fire `slotchange`.
   */
  #primaryActionsObserver = new MutationObserver(() => {
    void this.#onPrimaryActionsChange();
    this.requestUpdate();
  });

  /** Keeps the page from scrolling while the dialog is open, in WebKit only. */
  #scrollLock?: CSSStyleSheet;

  /** Whether the dialog was shown and that has not been followed by a handled close yet. */
  #shown = false;

  /** The open states still to be announced with a toggle event; the first one is being emitted. */
  #toggles: boolean[] = [];

  /** Keeps the dialog within the part of the page above the on-screen keyboard. */
  #visualViewport = new VisualViewportController(this, { target: () => this.dialog });

  /** @internal */
  @query('[part="body"]') body?: HTMLElement;

  /**
   * @internal Emits when the dialog is about to be cancelled: when the user presses Escape, clicks
   * outside the dialog, clicks the close button or a button with `sl-dialog-cancel`, or when
   * `requestClose()` is called. Call `preventDefault()` to keep the dialog open. When the user
   * presses Escape, the browser may not allow that, and the dialog closes anyway.
   */
  @event({ name: 'sl-cancel' }) cancelEvent!: EventEmitter<SlCancelEvent>;

  /** @internal The first primary action, when it has `sl-dialog-cancel`. */
  @state() cancelButton?: Button;

  /**
   * Determines whether a close button should be shown in the top right corner.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'close-button' }) closeButton?: boolean;

  /**
   * How the user can dismiss the dialog. Sets the `closedby` attribute of the `<dialog>`. Browsers
   * that do not support it yet, such as Safari, need the `dialog-closedby-polyfill`; without it,
   * clicking outside the dialog does nothing there.
   *
   * @default 'any'
   * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/closedBy
   */
  @property({ attribute: 'closedby' }) closedBy?: DialogClosedBy;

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
   * @deprecated The body no longer animates when the dialog opens, so this has no effect. It will be
   *   removed in the next major version.
   */
  @property({ type: Boolean, attribute: 'disable-body-animation' }) disableBodyAnimation = false;

  /** @deprecated Use `closedby="none"` instead. It will be removed in the next major version. */
  @property({ type: Boolean, attribute: 'disable-cancel' }) disableCancel?: boolean;

  /** How the user can dismiss the dialog, taking the deprecated `disableCancel` into account. */
  get #closedBy(): DialogClosedBy {
    return this.closedBy ?? (this.disableCancel ? 'none' : 'any');
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.inert = true;

    // Moving the dialog does not fire `slotchange`, so observe the primary actions again
    if (this.hasUpdated) {
      void this.#onPrimaryActionsChange();
    }
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();

    // The labels of the cancel button can be outside the dialog; stop observing them, also after a
    // primary actions change that is still waiting for the cancel button to render
    this.#primaryActionsObserver.disconnect();
    this.#primaryActionsChanges++;

    this.#unlockScroll();

    super.disconnectedCallback();
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    this.#updatePrimaryButtons();
  }

  override render(): TemplateResult {
    return html`
      <dialog
        @cancel=${this.#onCancel}
        @close=${this.#onClose}
        aria-labelledby="title"
        closedby=${this.#closedBy}
        role=${ifDefined(this.dialogRole === 'dialog' ? undefined : this.dialogRole)}
        part="dialog">
        <div part="header">${this.renderHeader()}</div>
        <div @scroll=${this.#onScroll} part="body">${this.renderBody()}</div>
        ${this.#media.mobile ? nothing : html`<div part="footer">${this.renderFooter()}</div>`}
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
                  ${
                    this.cancelButton
                      ? html`
                          <sl-button
                            @click=${this.#onCancelClick}
                            .ariaDisabled=${
                              this.cancelButton.button?.ariaDisabled === 'true' ? 'true' : null
                            }
                            aria-label=${
                              getForwardedAccessibleName(this.cancelButton) ||
                              msg('Close', { id: 'sl.common.close' })
                            }
                            ?disabled=${this.cancelButton.disabled}
                            class="sl-cancel"
                            fill="ghost"
                            variant="default">
                            <sl-icon name="xmark"></sl-icon>
                          </sl-button>
                        `
                      : nothing
                  }
                  <slot @slotchange=${this.#onPrimaryActionsChange} name="primary-actions">
                    ${this.renderPrimaryActions()}
                  </slot>
                `
              : nothing
          }
        </div>
        ${
          // On mobile, the ✕ of the cancel button already closes the dialog
          this.closeButton && !(this.#media.mobile && this.cancelButton)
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
      <slot @slotchange=${this.#onPrimaryActionsChange} name="primary-actions">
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

    this.#lockScroll();

    // Only follow the visual viewport while the dialog is open; `#onClose` stops it again
    this.#visualViewport.observe();

    // Observe size changes to the dialog and body
    this.#observer.observe(this.dialog!);
    this.#observer.observe(this.body!);

    // The previous close may still be waiting for its animations; make sure `close()` works again
    this.dialog?.classList.remove('closing');

    // The native dialog keeps the return value of the previous close; start without one, so a
    // cancel without a value does not return the value of an earlier close
    if (this.dialog) {
      this.dialog.returnValue = '';
    }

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

    if (CSS.supports('overlay', 'auto')) {
      this.dialog.close(returnValue);
    } else {
      // Without overlay support (Safari/Firefox), trigger the exit transition
      // while the dialog is still in the top layer.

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
   * Request the dialog to close, as if the user cancelled it. This emits an `sl-cancel` event,
   * which you can prevent to keep the dialog open. If not prevented, the dialog will close.
   *
   * @param returnValue - Optional value to set as the dialog's return value.
   */
  requestClose(returnValue?: string): void {
    if (!this.dialog?.open || this.dialog.classList.contains('closing')) {
      return;
    }

    this.#cancel(returnValue);
  }

  #onCancel(event: Event): void {
    // The user pressed Escape or clicked outside the dialog: emit `sl-cancel` first, and close the
    // dialog with its transition. If the browser does not allow preventing this, it closes anyway.
    event.preventDefault();

    // Use `requestClose()`, so a second Escape or backdrop click while the dialog is closing does
    // not emit another `sl-cancel` that can no longer keep it open
    if (this.#closedBy !== 'none') {
      this.requestClose();
    }
  }

  #onCancelClick(): void {
    // Click the native button inside the cancel button the ✕ stands in for, so the checks and
    // behavior of the cancel button (such as `aria-disabled` and `type="reset"`) and its own click
    // listeners run too
    this.cancelButton?.button?.click();
  }

  #onClick(event: MouseEvent): void {
    const button = event.composedPath().find((el): el is Button => el instanceof Button);

    if (!button || button.disabled) {
      return;
    }

    if (button.hasAttribute('sl-dialog-cancel')) {
      // An empty value is a valid return value
      this.requestClose(button.getAttribute('sl-dialog-cancel') ?? undefined);
    } else if (button.hasAttribute('sl-dialog-close')) {
      this.close(button.getAttribute('sl-dialog-close') ?? undefined);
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

    // Re-enable scrolling now that the dialog is actually closed
    this.#unlockScroll();

    // A closed dialog usually stays in the DOM, so the controller will not stop on its own
    this.#visualViewport.disconnect();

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

    this.requestClose();
  }

  async #onPrimaryActionsChange(): Promise<void> {
    const change = ++this.#primaryActionsChanges,
      slot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="primary-actions"]'),
      actions = slot?.assignedElements({ flatten: true }) ?? [],
      [first] = actions,
      // Without slotted actions, `flatten` returns the fallback content of `renderPrimaryActions()`,
      // which gets no ✕ (and is not hidden for one)
      cancelButton =
        first instanceof Button &&
        first.parentElement !== slot &&
        first.hasAttribute('sl-dialog-cancel')
          ? first
          : undefined;

    this.#primaryActionsObserver.disconnect();
    actions.forEach(action =>
      this.#primaryActionsObserver.observe(action, {
        attributeFilter: ['aria-label', 'aria-labelledby', 'disabled', 'sl-dialog-cancel'],
        // The ✕ is named after the text of the cancel button
        characterData: true,
        childList: true,
        subtree: true
      })
    );

    this.#updatePrimaryButtons();

    // The ✕ is named after the cancel button, which needs to have rendered for that
    await cancelButton?.updateComplete;

    if (change === this.#primaryActionsChanges) {
      this.cancelButton = cancelButton;

      // The cancel button moves ARIA attributes to its native button, so observe that one, and the
      // text of the elements that label it: the ✕ mirrors its state and is named after it
      if (cancelButton?.button) {
        this.#primaryActionsObserver.observe(cancelButton.button, {
          attributeFilter: ['aria-disabled', 'aria-label', 'aria-labelledby']
        });

        cancelButton.button.ariaLabelledByElements?.forEach(label =>
          this.#primaryActionsObserver.observe(label, {
            characterData: true,
            childList: true,
            subtree: true
          })
        );
      }
    }
  }

  #onScroll(): void {
    const { clientHeight, scrollTop, scrollHeight } = this.body!;

    // Toggle sticky header when scrolling down
    this.renderRoot.querySelector('[part="header"]')?.toggleAttribute('sticky', scrollTop > 0);

    // Toggle sticky footer when not at bottom. `clientHeight` and `scrollHeight` are rounded, but
    // `scrollTop` is not, so at the bottom they can be up to 1px apart. Without that margin, the footer
    // stays sticky at the bottom, or keeps toggling: its border changes the height of the body.
    this.renderRoot
      .querySelector('[part="footer"]')
      ?.toggleAttribute('sticky', scrollHeight - scrollTop - clientHeight > 1);
  }

  /** Emit `sl-cancel`, and close the dialog unless the event was prevented. */
  #cancel(returnValue?: string): void {
    if (this.cancelEvent.emit(undefined, { cancelable: true })) {
      this.close(returnValue);
    }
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

  /**
   * Keep the page from scrolling, in WebKit only. Other browsers do that with `overscroll-behavior`
   * in the styles, but WebKit ignores it on an element that has nothing to scroll, like the
   * backdrop. A stylesheet of its own, so it does not matter in which order overlays close.
   *
   * Remove this, and `#unlockScroll()`, when all supported versions of Safari have the fix for
   * https://bugs.webkit.org/show_bug.cgi?id=243452
   */
  #lockScroll(): void {
    // This cannot be feature detected. Unlike the user agent, the vendor is the same in every
    // WebKit browser, including the web view of an iOS app.
    if (this.#scrollLock || !navigator.vendor.startsWith('Apple')) {
      return;
    }

    this.#scrollLock = new CSSStyleSheet();
    this.#scrollLock.replaceSync('html { overflow: hidden !important; }');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, this.#scrollLock];
  }

  /** Let the page scroll again; see `#lockScroll()`. */
  #unlockScroll(): void {
    if (this.#scrollLock) {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        sheet => sheet !== this.#scrollLock
      );
      this.#scrollLock = undefined;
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
      // On mobile, the first button dismisses from the leading edge of the header and the last
      // button commits from the trailing edge, as a filled button.
      buttons.at(0)?.setAttribute('fill', this.#media.mobile ? 'ghost' : 'outline');
      buttons.at(-1)?.setAttribute('fill', 'solid');
    } else {
      buttons.at(0)?.setAttribute('fill', this.#media.mobile ? 'link' : 'solid');
    }
  }
}
