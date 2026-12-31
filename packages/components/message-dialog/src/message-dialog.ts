import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button, type ButtonFill, type ButtonVariant } from '@sl-design-system/button';
import { ButtonBar } from '@sl-design-system/button-bar';
import { Dialog } from '@sl-design-system/dialog';
import { type FormControl, FormField, type SlValidateEvent } from '@sl-design-system/form';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { type SlCancelEvent } from '@sl-design-system/shared/events.js';
import { TextField } from '@sl-design-system/text-field';
import { type CSSResultGroup, LitElement, type TemplateResult, html, nothing } from 'lit';
import { property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './message-dialog.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-message-dialog': MessageDialog;
  }
}

// oxlint-disable-next-line typescript/no-explicit-any
export interface MessageDialogConfig<T = any> {
  title?: string;
  message: string | TemplateResult;
  buttons?: Array<MessageDialogButton<T>>;
  disableCancel?: boolean;

  /**
   * Asks the user to type this text before they can continue. Use this for destructive actions that
   * are hard to undo. When the user clicks a button marked with `requiresConfirmation` before the
   * text field contains this text, the field shows an error and the dialog stays open. You can also
   * pass an object with a custom label for the text field. If the text is empty or only contains
   * whitespace, there is no text field and all buttons work right away.
   */
  typeToConfirm?: string | MessageDialogTypeToConfirm;
}

export interface MessageDialogTypeToConfirm {
  /** The label of the text field. Defaults to "Type "{text}" to confirm". */
  label?: string;

  /** The text the user has to type. Case and surrounding whitespace are ignored. */
  text: string;
}

// oxlint-disable-next-line typescript/no-explicit-any
export interface MessageDialogButton<T = any> {
  action?(): void;
  autofocus?: boolean;
  fill?: ButtonFill;

  /**
   * Whether this button only works once the user typed the `typeToConfirm` text. Until then,
   * clicking it shows an error on the text field instead.
   */
  requiresConfirmation?: boolean;

  text: string;
  value?: T;
  variant?: ButtonVariant;
}

/**
 * Use this component to show alerts, confirmations, or custom dialogs.
 *
 * This component is meant to be used as a static class. Not as a declarative component. For
 * example:
 *
 * ```js
 * await MessageDialog.alert('Hello, world!');
 * // Dialog has been closed or cancelled at this point
 * ```
 *
 * @csspart dialog - The dialog element
 */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class MessageDialog<T = any> extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      ...Dialog.scopedElements,
      'sl-button': Button,
      'sl-button-bar': ButtonBar,
      'sl-form-field': FormField,
      'sl-text-field': TextField
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /**
   * Shows an alert message to the user with an OK button by default.
   *
   * @param message - The message to display.
   * @param title - The title of the dialog.
   */
  static async alert(
    message: string,
    title = msg('Alert', { id: 'sl.messageDialog.alertTitle' })
  ): Promise<void> {
    return await this.show({
      buttons: [
        {
          autofocus: true,
          text: msg('OK', { id: 'sl.messageDialog.okButton' }),
          variant: 'primary'
        }
      ],
      title,
      message
    });
  }

  /**
   * Shows a confirmation dialog to the user with OK and Cancel buttons by default.
   *
   * Returns a promise that resolves with `true` if the user clicks OK, `false` if the user clicks
   * Cancel, or `undefined` if the user closes the dialog.
   *
   * Pass `typeToConfirm` in the options to make the user type a text before the OK button works.
   *
   * @param message - The message to display.
   * @param title - The title of the dialog.
   * @param options - Extra options, such as `typeToConfirm`.
   */
  static async confirm(
    message: string,
    title = msg('Confirm', { id: 'sl.messageDialog.confirmTitle' }),
    options: Pick<MessageDialogConfig, 'typeToConfirm'> = {}
  ): Promise<boolean | undefined> {
    return await this.show<boolean>({
      buttons: [
        {
          text: msg('Cancel', { id: 'sl.messageDialog.cancelButton' }),
          value: false,
          autofocus: true,
          fill: 'outline',
          variant: 'primary'
        },
        {
          text: msg('OK', { id: 'sl.messageDialog.okButton' }),
          value: true,
          variant: 'primary',
          requiresConfirmation: !!options.typeToConfirm
        }
      ],
      title,
      message,
      typeToConfirm: options.typeToConfirm
    });
  }

  /**
   * Shows a message dialog to the user. Use this method to display custom dialogs with any number
   * of buttons.
   *
   * Returns a promise that resolves with the value of the button that was clicked, or `undefined`
   * if the dialog was closed.
   *
   * @param config - The configuration for the dialog.
   */
  // oxlint-disable-next-line typescript/no-explicit-any
  static async show<T = any>(config: MessageDialogConfig<T>): Promise<T | undefined> {
    return await new Promise<T | undefined>(resolve => {
      config.buttons = config.buttons?.map(button => {
        const action = button.action;

        button.action = () => {
          action?.();
          resolve(button.value);
        };

        return button;
      });

      const dialog = document.createElement('sl-message-dialog');
      dialog.config = config;
      dialog.addEventListener('sl-cancel', () => resolve(undefined));

      document.body.appendChild(dialog);
      void dialog.updateComplete.then(() => dialog.showModal());
    });
  }

  /** Keeps the page from scrolling while the dialog is open, in WebKit only. */
  #scrollLock?: CSSStyleSheet;

  /** @internal Emits when the dialog is cancelled. */
  @event({ name: 'sl-cancel' }) cancelEvent!: EventEmitter<SlCancelEvent>;

  /** The configuration of the message dialog. */
  @property({ attribute: false }) config?: MessageDialogConfig<T>;

  /** @internal */
  @query('dialog') dialog?: HTMLDialogElement;

  /** @internal */
  @query('#type-to-confirm-field') formField?: FormField;

  /** @internal */
  @query('#type-to-confirm') textField?: TextField;

  /** @internal The normalized config, or `undefined` if there is no text to type. */
  get typeToConfirm(): MessageDialogTypeToConfirm | undefined {
    const config = this.config?.typeToConfirm,
      typeToConfirm = typeof config === 'string' ? { text: config } : config;

    return typeToConfirm?.text.trim() ? typeToConfirm : undefined;
  }

  override disconnectedCallback(): void {
    this.#unlockScroll();

    super.disconnectedCallback();
  }

  override render(): TemplateResult {
    const { buttons, message, title } = this.config ?? {},
      typeToConfirm = this.typeToConfirm;

    return html`
      <dialog
        @cancel=${this.#onCancel}
        @click=${this.#onClick}
        @close=${this.#onClose}
        @keydown=${this.#onKeydown}
        aria-labelledby="title"
        part="dialog"
        role="alertdialog">
        <h1 id="title">${title}</h1>
        <p>${message}</p>
        ${
          typeToConfirm
            ? html`
                <sl-form-field
                  id="type-to-confirm-field"
                  label=${
                    typeToConfirm.label ??
                    msg(str`Type "${typeToConfirm.text}" to confirm`, {
                      id: 'sl.messageDialog.typeToConfirm'
                    })
                  }>
                  <sl-text-field
                    @keydown=${this.#onTextFieldKeydown}
                    @sl-validate=${this.#onTextFieldValidate}
                    autocomplete="off"
                    autofocus
                    id="type-to-confirm">
                    <input
                      autocapitalize="none"
                      autocorrect="off"
                      slot="input"
                      spellcheck="false"
                      writingsuggestions="false" />
                  </sl-text-field>
                </sl-form-field>
              `
            : nothing
        }
        <sl-button-bar align="end">
          ${buttons?.map(
            button => html`
              <sl-button
                @click=${() => this.#onButtonClick(button)}
                ?autofocus=${button.autofocus && !typeToConfirm}
                fill=${ifDefined(button.fill)}
                variant=${ifDefined(button.variant)}>
                ${button.text}
              </sl-button>
            `
          )}
        </sl-button-bar>
      </dialog>
    `;
  }

  /** Show the message dialog as a modal, in the top layer, with a backdrop. */
  showModal(): void {
    this.#lockScroll();
    this.dialog?.showModal();
  }

  /** Close the message dialog. */
  close(): void {
    this.dialog?.close();
  }

  async #onButtonClick(button: MessageDialogButton): Promise<void> {
    if (button.requiresConfirmation && this.textField) {
      // Validate now: `reportValidity()` reads the validity before it emits `sl-validate`
      this.#validate(this.textField);

      if (!this.textField.reportValidity()) {
        // Wait for the error to render, otherwise the input has no description yet when it receives
        // focus and screen readers only announce the label
        await Promise.all([this.formField?.updateComplete, this.textField.updateComplete]);

        this.textField.focus();

        return;
      }
    }

    this.dialog?.close();

    // Wait until all animations have finished before triggering the action
    await Promise.allSettled(
      this.dialog?.getAnimations({ subtree: true }).map(a => a.finished) ?? []
    );

    button.action?.();
  }

  async #onCancel(): Promise<void> {
    // Wait for close animation to start
    await new Promise(resolve => setTimeout(resolve));

    // Wait until all animations have finished before triggering the action
    await Promise.allSettled(
      this.dialog?.getAnimations({ subtree: true }).map(a => a.finished) ?? []
    );

    this.cancelEvent.emit();
  }

  async #onClick(event: PointerEvent): Promise<void> {
    // Clicks on the backdrop target the dialog itself; this also skips keyboard activated buttons,
    // whose click event has no coordinates
    if (this.config?.disableCancel || event.target !== this.dialog) {
      return;
    }

    const rect = this.dialog.getBoundingClientRect();

    // Check if the user clicked on the backdrop
    if (
      event.clientY < rect.top ||
      event.clientY > rect.bottom ||
      event.clientX < rect.left ||
      event.clientX > rect.right
    ) {
      event.preventDefault();
      event.stopPropagation();

      this.dialog?.close();

      // Wait until all animations have finished before triggering the action
      await Promise.allSettled(
        this.dialog?.getAnimations({ subtree: true }).map(a => a.finished) ?? []
      );

      this.cancelEvent.emit();
    }
  }

  #onClose(): void {
    // The native close event is queued, so the dialog may have been opened again since
    if (!this.dialog?.open) {
      this.#unlockScroll();
    }
  }

  #onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.config?.disableCancel) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  #onTextFieldKeydown(event: KeyboardEvent): void {
    // Ignore the Enter that commits an IME candidate; the user is still typing
    if (event.key !== 'Enter' || event.isComposing) {
      return;
    }

    const button = this.config?.buttons?.find(b => b.requiresConfirmation);
    if (button) {
      event.preventDefault();

      void this.#onButtonClick(button);
    }
  }

  #onTextFieldValidate(event: SlValidateEvent): void {
    this.#validate(event.target);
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

  /**
   * Marks the text field as invalid until it contains the `typeToConfirm` text. This ignores case
   * and surrounding whitespace, since those differences are hard to notice for some users.
   */
  #validate(textField: HTMLElement & FormControl): void {
    const text = this.typeToConfirm?.text ?? '',
      normalize = (value: string) => value.normalize().trim().toLowerCase();

    textField.setCustomValidity(
      normalize((textField.formValue as string | undefined) ?? '') === normalize(text)
        ? ''
        : msg(str`The text doesn't match. Type "${text}".`, {
            id: 'sl.messageDialog.typeToConfirmError'
          })
    );
  }
}
