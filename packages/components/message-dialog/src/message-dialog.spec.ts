import { html } from 'lit';
import { spy } from 'sinon';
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
    let input: HTMLInputElement, okButton: HTMLElement;

    beforeEach(async () => {
      promise = MessageDialog.confirm('Delete the subject?', 'Delete subject', {
        typeToConfirm: 'Math'
      });

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
      okButton = dialog.querySelectorAll<HTMLElement>('sl-button')[1];

      // Wait for the text field to render its input
      await new Promise(resolve => setTimeout(resolve));

      input = dialog.querySelector('sl-text-field input')!;
    });

    it('should have a text field', () => {
      expect(dialog.querySelector('sl-text-field')).to.exist;
    });

    it('should have a default label', () => {
      expect(dialog.querySelector('sl-form-field')).to.have.attribute(
        'label',
        'Type "Math" to confirm'
      );
    });

    it('should focus the text field', () => {
      expect((dialog.getRootNode() as ShadowRoot).activeElement).to.equal(input);
    });

    it('should have a disabled OK button', () => {
      expect(okButton).to.have.attribute('disabled');
    });

    it('should not disable the Cancel button', () => {
      expect(dialog.querySelector('sl-button')).not.to.have.attribute('disabled');
    });

    it('should keep the OK button disabled when the text does not match', async () => {
      await userEvent.type(input, 'math');

      expect(okButton).to.have.attribute('disabled');
    });

    it('should enable the OK button when the text matches', async () => {
      await userEvent.type(input, 'Math');

      expect(okButton).not.to.have.attribute('disabled');
    });

    it('should resolve the promise with true when the OK button is clicked', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'Math');
      okButton.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith(true);
    });

    it('should resolve the promise with true when pressing Enter after typing the text', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'Math{Enter}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).to.have.been.calledWith(true);
    });

    it('should not resolve the promise when pressing Enter to commit an IME composition', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'Math');
      input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          composed: true
        })
      );
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).not.to.have.been.called;
    });

    it('should not resolve the promise when pressing Enter before the text matches', async () => {
      const onResolve = spy();

      void promise.then(onResolve);

      await userEvent.type(input, 'Mat{Enter}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(onResolve).not.to.have.been.called;
    });
  });

  describe('show with typeToConfirm', () => {
    beforeEach(async () => {
      promise = MessageDialog.show({
        title: 'Delete subject',
        message: 'This cannot be undone.',
        buttons: [
          { text: 'Cancel', value: false, autofocus: true },
          { text: 'Delete', value: true, variant: 'danger', requiresConfirmation: true }
        ],
        typeToConfirm: { text: 'Math', label: 'Type the name of the subject' }
      });

      const messageDialog = document.querySelector('sl-message-dialog')!;
      await messageDialog.updateComplete;

      dialog = messageDialog.renderRoot.querySelector('dialog')!;
    });

    it('should have a custom label', () => {
      expect(dialog.querySelector('sl-form-field')).to.have.attribute(
        'label',
        'Type the name of the subject'
      );
    });

    it('should only disable the buttons that require confirmation', () => {
      const buttons = dialog.querySelectorAll('sl-button');

      expect(buttons[0]).not.to.have.attribute('disabled');
      expect(buttons[1]).to.have.attribute('disabled');
    });

    it('should not autofocus a button', () => {
      expect(dialog.querySelector('sl-button')).not.to.have.attribute('autofocus');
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

    it('should not disable the button', () => {
      expect(dialog.querySelector('sl-button')).not.to.have.attribute('disabled');
    });
  });
});
