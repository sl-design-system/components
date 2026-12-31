import { html } from 'lit';
import { type SinonStub, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { MessageDialog } from './message-dialog.js';
import './register.js';

describe('sl-message-dialog', () => {
  let dialog: HTMLDialogElement, promise: Promise<unknown>;

  afterEach(() => document.querySelector('sl-message-dialog')?.remove());

  describe('alert', () => {
    beforeEach(async () => {
      promise = MessageDialog.alert('This is an alert message.');

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should have an alertdialog role on the native dialog', () => {
      expect(dialog).to.have.attribute('role', 'alertdialog');
    });

    it('should expose the native dialog as a part', () => {
      expect(dialog).to.have.attribute('part', 'dialog');
    });

    it('should have a dialog that is labelled by a heading', () => {
      expect(dialog).to.have.attribute('aria-labelledby', 'title');
      expect(dialog.querySelector('h1')).to.have.id('title');
    });

    it('should have an "Alert" title', () => {
      expect(dialog.querySelector('h1')).to.have.text('Alert');
    });

    it('should have a message', () => {
      expect(dialog.querySelector('p')).to.have.text('This is an alert message.');
    });

    it('should have an OK button', () => {
      const buttons = dialog.querySelectorAll('sl-button');

      expect(buttons).to.have.length(1);
      expect(buttons[0]).to.have.trimmed.text('OK');
    });

    it('should return a promise', () => {
      expect(promise).to.be.an.instanceOf(Promise);
    });

    it('should resolve the promise with undefined when the dialog is cancelled', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.keyboard('{Escape}');

      // Wait for the event to be emitted
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith(undefined);
    });

    it('should resolve the promise when the OK button is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onResolve).to.have.been.calledWith(undefined);
    });
  });

  describe('scrolling', () => {
    let messageDialog: MessageDialog, vendor: SinonStub;

    /** Whether the page is kept from scrolling with the workaround for WebKit. */
    const isLocked = (): boolean =>
      getComputedStyle(document.documentElement).overflow === 'hidden';

    // Test the workaround in every browser
    beforeEach(async () => {
      vendor = stub(Navigator.prototype, 'vendor').get(() => 'Apple Computer, Inc.');

      messageDialog = document.createElement('sl-message-dialog');
      messageDialog.config = { message: 'Message' };
      document.body.append(messageDialog);
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    afterEach(() => vendor.restore());

    it('should lock scrolling while open in WebKit', async () => {
      expect(isLocked()).to.be.false;

      messageDialog.showModal();
      expect(isLocked()).to.be.true;

      messageDialog.close();
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(isLocked()).to.be.false;
    });

    it('should stay locked when reopened right after closing', async () => {
      messageDialog.showModal();
      messageDialog.close();
      messageDialog.showModal();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(isLocked()).to.be.true;
    });

    it('should unlock scrolling when removed while open', () => {
      messageDialog.showModal();
      messageDialog.remove();

      expect(isLocked()).to.be.false;
    });

    it('should leave scrolling to the styles outside WebKit', () => {
      vendor.get(() => 'Google Inc.');
      messageDialog.showModal();

      expect(isLocked()).to.be.false;

      // Scrolling over the backdrop only stays there when the dialog is a scroll container as well
      [getComputedStyle(dialog), getComputedStyle(dialog, '::backdrop')].forEach(style => {
        expect(style.overflow).to.be.oneOf(['auto', 'hidden']);
        expect(style.overscrollBehavior).to.equal('contain');
      });
    });
  });

  describe('alert with title', () => {
    beforeEach(async () => {
      promise = MessageDialog.alert('This is an alert message.', 'Custom title');

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should have a custom title', () => {
      expect(dialog.querySelector('h1')).to.have.text('Custom title');
    });
  });

  describe('confirm', () => {
    beforeEach(async () => {
      promise = MessageDialog.confirm('This is a confirmation message.');

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should have an alertdialog role on the native dialog', () => {
      expect(dialog).to.have.attribute('role', 'alertdialog');
    });

    it('should have an "Confirm" title', () => {
      expect(dialog.querySelector('h1')).to.have.text('Confirm');
    });

    it('should have a message', () => {
      expect(dialog.querySelector('p')).to.have.text('This is a confirmation message.');
    });

    it('should have Cancel and OK buttons', () => {
      const buttons = dialog.querySelectorAll('sl-button');

      expect(buttons).to.have.length(2);
      expect(buttons[0]).to.have.trimmed.text('Cancel');
      expect(buttons[1]).to.have.trimmed.text('OK');
    });

    it('should return a promise', () => {
      expect(promise).to.be.an.instanceOf(Promise);
    });

    it('should resolve the promise with undefined when the dialog is cancelled', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.keyboard('{Escape}');

      // Wait for component to stabilize
      await new Promise(resolve => setTimeout(resolve));

      expect(onResolve).to.have.been.calledWith(undefined);
    });

    it('should resolve the promise with undefined when the backdrop is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.click(dialog, { position: { x: -20, y: -20 } });
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith(undefined);
    });

    it('should not resolve the promise when clicking inside the dialog', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.click(dialog, { position: { x: 5, y: 5 } });
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).not.to.have.been.called;
    });

    it('should resolve the promise with false when the Cancel button is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onResolve).to.have.been.calledWith(false);
    });

    it('should resolve the promise with true when the OK button is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onResolve).to.have.been.calledWith(true);
    });
  });

  describe('confirm with title', () => {
    beforeEach(async () => {
      promise = MessageDialog.confirm('This is a confirmation message.', 'Custom title');

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should have a custom title', () => {
      expect(dialog.querySelector('h1')).to.have.text('Custom title');
    });
  });

  describe('show', () => {
    beforeEach(async () => {
      promise = MessageDialog.show({
        title: 'Title',
        message: html`This is a message with <strong>HTML</strong>!`,
        buttons: [
          { text: 'No, run away!', fill: 'outline', value: 'NO', variant: 'primary' },
          { text: "Yes, I don't care what it does", value: 'YES', variant: 'danger' }
        ],
        disableCancel: true
      });

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should have an alertdialog role on the native dialog', () => {
      expect(dialog).to.have.attribute('role', 'alertdialog');
    });

    it('should have a title', () => {
      expect(dialog.querySelector('h1')).to.have.text('Title');
    });

    it('should have a custom message', () => {
      const html = dialog.querySelector('p')?.innerHTML;

      // Use match instead of equal because the HTML includes a Lit placeholder comment
      expect(html).to.match(/This is a message with <strong>HTML<\/strong>!/);
    });

    it('should have custom buttons', () => {
      const buttons = dialog.querySelectorAll('sl-button');

      expect(buttons).to.have.length(2);
      expect(buttons[0]).to.have.trimmed.text('No, run away!');
      expect(buttons[0]).to.have.attribute('fill', 'outline');
      expect(buttons[0]).to.have.attribute('variant', 'primary');
      expect(buttons[1]).to.have.trimmed.text("Yes, I don't care what it does");
      expect(buttons[1]).to.have.attribute('variant', 'danger');
    });

    it('should not resolve the promise when trying to cancel the dialog', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.keyboard('{Escape}');

      // Wait for component to stabilize
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).not.to.have.been.called;
    });

    it('should resolve the promise with "NO" when the first button is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith('NO');
    });

    it('should resolve the promise with "YES" when the danger button is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button[variant="danger"]')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith('YES');
    });
  });

  describe('confirm with typeToConfirm', () => {
    let formField: HTMLElement,
      input: HTMLInputElement,
      okButton: HTMLElement,
      textField: HTMLElement;

    const waitForUpdate = () => new Promise(resolve => setTimeout(resolve, 50));

    beforeEach(async () => {
      promise = MessageDialog.confirm('This deletes the account.', 'Delete account', {
        typeToConfirm: 'jane.doe'
      });

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
      okButton = dialog.querySelectorAll<HTMLElement>('sl-button')[1];
      formField = dialog.querySelector('sl-form-field')!;
      textField = dialog.querySelector('sl-text-field')!;

      // Wait for the text field to render its input
      await new Promise(resolve => setTimeout(resolve));

      input = textField.querySelector('input')!;
    });

    it('should have a text field', () => {
      expect(textField).to.exist;
    });

    it('should have a default label', () => {
      expect(formField).to.have.attribute('label', 'Type "jane.doe" to confirm');
    });

    it('should focus the text field', () => {
      expect((dialog.getRootNode() as ShadowRoot).activeElement).to.equal(input);
    });

    it('should not disable the OK button', () => {
      expect(okButton).not.to.have.attribute('disabled');
    });

    it('should not show an error before the OK button is clicked', async () => {
      await userEvent.type(input, 'jane');
      await waitForUpdate();

      expect(textField).not.to.have.attribute('show-validity');
      expect(formField.querySelector('sl-error')).not.to.exist;
    });

    it('should show an error when the OK button is clicked before typing the text', async () => {
      await userEvent.click(okButton);
      await waitForUpdate();

      expect(textField).to.have.attribute('show-validity', 'invalid');
      expect(formField.querySelector('sl-error')).to.have.trimmed.text(
        'The text doesn\'t match. Type "jane.doe".'
      );
    });

    it('should show an error when the OK button is clicked and the text does not match', async () => {
      await userEvent.type(input, 'jane.do');
      await userEvent.click(okButton);
      await waitForUpdate();

      expect(textField).to.have.attribute('show-validity', 'invalid');
    });

    it('should ignore case when matching the text', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'Jane.DOE');
      await userEvent.click(okButton);
      await waitForUpdate();

      expect(onResolve).to.have.been.calledWith(true);
    });

    it('should ignore surrounding whitespace when matching the text', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, ' jane.doe ');
      await userEvent.click(okButton);
      await waitForUpdate();

      expect(onResolve).to.have.been.calledWith(true);
    });

    it('should disable all typing assistance on the input', () => {
      expect(textField.querySelectorAll('input')).to.have.length(1);
      expect(input).to.have.attribute('autocapitalize', 'none');
      expect(input).to.have.attribute('autocomplete', 'off');
      expect(input).to.have.attribute('autocorrect', 'off');
      expect(input).to.have.attribute('spellcheck', 'false');
      expect(input).to.have.attribute('writingsuggestions', 'false');
    });

    it('should keep the dialog open when the OK button is clicked before typing the text', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.click(okButton);
      await waitForUpdate();

      expect(onResolve).not.to.have.been.called;
      expect(dialog).to.have.attribute('open');
    });

    it('should keep the dialog open when the OK button is activated with the keyboard before typing the text', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      okButton.focus();
      await userEvent.keyboard('{Enter}');
      await waitForUpdate();

      expect(onResolve).not.to.have.been.called;
      expect(dialog).to.have.attribute('open');
      expect(textField).to.have.attribute('show-validity', 'invalid');
    });

    it('should link the error to the input before focusing it when the OK button is clicked', async () => {
      let description: string | undefined, invalid: string | null | undefined;

      okButton.focus();

      // Screen readers read the description at the moment the input receives focus
      input.addEventListener('focus', () => {
        const ids = input.getAttribute('aria-describedby')?.split(' ') ?? [];

        description = ids
          .map(id => formField.querySelector(`#${id}`)?.textContent?.trim())
          .join(' ');
        invalid = input.getAttribute('aria-invalid');
      });

      await userEvent.keyboard('{Enter}');
      await waitForUpdate();

      expect(description).to.equal('The text doesn\'t match. Type "jane.doe".');
      expect(invalid).to.equal('true');
    });

    it('should focus the text field when the OK button is clicked before typing the text', async () => {
      await userEvent.click(okButton);
      await waitForUpdate();

      expect((dialog.getRootNode() as ShadowRoot).activeElement).to.equal(input);
    });

    it('should remove the error once the text matches', async () => {
      await userEvent.click(okButton);
      await waitForUpdate();

      await userEvent.type(input, 'jane.doe');
      await waitForUpdate();

      expect(textField).not.to.have.attribute('show-validity', 'invalid');
      expect(formField.querySelector('sl-error')).not.to.exist;
    });

    it('should resolve the promise with true when the OK button is clicked after typing the text', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'jane.doe');
      await userEvent.click(okButton);
      await waitForUpdate();

      expect(onResolve).to.have.been.calledWith(true);
    });

    it('should resolve the promise with false when the Cancel button is clicked without typing', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button')?.click();
      await waitForUpdate();

      expect(onResolve).to.have.been.calledWith(false);
    });

    it('should resolve the promise with true when pressing Enter after typing the text', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'jane.doe{Enter}');
      await waitForUpdate();

      expect(onResolve).to.have.been.calledWith(true);
    });

    it('should show an error when pressing Enter before the text matches', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'jane{Enter}');
      await waitForUpdate();

      expect(onResolve).not.to.have.been.called;
      expect(textField).to.have.attribute('show-validity', 'invalid');
    });

    it('should not resolve the promise when pressing Enter to commit an IME composition', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'jane.doe');
      input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          composed: true
        })
      );
      await waitForUpdate();

      expect(onResolve).not.to.have.been.called;
    });
  });

  describe('show with typeToConfirm', () => {
    beforeEach(async () => {
      promise = MessageDialog.show({
        title: 'Delete account',
        message: 'This cannot be undone.',
        buttons: [
          { text: 'Keep account', value: false, autofocus: true },
          { text: 'Delete account', value: true, variant: 'danger', requiresConfirmation: true }
        ],
        typeToConfirm: { text: 'delete my account', label: 'To confirm, type "delete my account"' }
      });

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should have a custom label', () => {
      expect(dialog.querySelector('sl-form-field')).to.have.attribute(
        'label',
        'To confirm, type "delete my account"'
      );
    });

    it('should not autofocus a button', () => {
      expect(dialog.querySelector('sl-button')).not.to.have.attribute('autofocus');
    });

    it('should close the dialog with a button that does not require confirmation', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith(false);
    });
  });

  describe('show with typeToConfirm and a form in the message', () => {
    let button: HTMLElement, input: HTMLInputElement;

    beforeEach(async () => {
      promise = MessageDialog.show({
        message: html`
          <sl-form-field label="Subject">
            <sl-text-field value="Math"></sl-text-field>
          </sl-form-field>
        `,
        buttons: [{ text: 'Delete', value: true, requiresConfirmation: true }],
        typeToConfirm: 'Math'
      });

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;

      // Wait for the text field to render its input
      await new Promise(resolve => setTimeout(resolve));

      button = dialog.querySelector('sl-button')!;
      input = dialog.querySelector('#type-to-confirm input')!;
    });

    it('should not accept the value of the text field in the message', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.click(button);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).not.to.have.been.called;
      expect((dialog.getRootNode() as ShadowRoot).activeElement).to.equal(input);
    });

    it('should resolve the promise once the text is typed', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'Math');
      await userEvent.click(button);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith(true);
    });
  });

  ['', '   ', { text: '' }, { text: '   ', label: 'Type nothing' }].forEach(typeToConfirm => {
    describe(`show with typeToConfirm ${JSON.stringify(typeToConfirm)}`, () => {
      beforeEach(async () => {
        promise = MessageDialog.show({
          message: 'Are you sure?',
          buttons: [{ text: 'Delete', value: true, autofocus: true, requiresConfirmation: true }],
          typeToConfirm
        });

        const messageDialog = document.querySelector('sl-message-dialog')!;
        await messageDialog.updateComplete;

        dialog = messageDialog.renderRoot.querySelector('dialog')!;
      });

      it('should not have a text field', () => {
        expect(dialog.querySelector('sl-form-field')).not.to.exist;
        expect(dialog.querySelector('sl-text-field')).not.to.exist;
      });

      it('should autofocus the button', () => {
        expect(dialog.querySelector('sl-button')).to.have.attribute('autofocus');
      });

      it('should resolve the promise when the button is clicked', async () => {
        const onResolve = spy();

        void promise.then(onResolve);

        await userEvent.click(dialog.querySelector('sl-button')!);
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(onResolve).to.have.been.calledWith(true);
      });
    });
  });

  describe('show without typeToConfirm', () => {
    beforeEach(async () => {
      promise = MessageDialog.show({
        message: 'Are you sure?',
        buttons: [{ text: 'Delete', value: true, requiresConfirmation: true }]
      });

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should not have a text field', () => {
      expect(dialog.querySelector('sl-text-field')).not.to.exist;
    });

    it('should resolve the promise when a button that requires confirmation is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      dialog.querySelector<HTMLElement>('sl-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith(true);
    });
  });
});
