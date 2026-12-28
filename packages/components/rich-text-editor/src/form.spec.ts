import { type Form } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { AllSelection } from 'prosemirror-state';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './register.js';
import { type RichTextEditor } from './rich-text-editor.js';

const content = (el: RichTextEditor): HTMLElement =>
  el.querySelector<HTMLElement>('.sl-rich-text-editor-content')!;

const toolbarButton = (el: RichTextEditor, id: string): HTMLElement =>
  el.renderRoot.querySelector<HTMLElement>(`[id$="-${id}"]`) ??
  el.renderRoot
    .querySelector<HTMLElement>(`sl-icon[name$="-${id}"]`)!
    .closest<HTMLElement>('sl-toggle-button, sl-button')!;

describe('form', () => {
  let el: RichTextEditor;

  const type = (text: string): void => el.view!.dispatch(el.view!.state.tr.insertText(text));

  it('should keep a custom error until it is removed', async () => {
    el = await fixture(html`
      <sl-rich-text-editor custom-validity="Too vague" required></sl-rich-text-editor>
    `);

    expect(el.validationMessage).to.equal('Too vague');

    type('Hello');
    expect(el.validity.customError).to.be.true;
    expect(el.validationMessage).to.equal('Too vague');

    el.setCustomValidity('');
    expect(el.valid).to.be.true;
  });

  it('should still have its own errors after a custom error is removed', async () => {
    el = await fixture(html`<sl-rich-text-editor required></sl-rich-text-editor>`);
    el.setCustomValidity('Wrong');
    el.setCustomValidity('');
    expect(el.validity.valueMissing).to.be.true;

    // The usual way to add custom validation.
    el.addEventListener('sl-validate', () => el.setCustomValidity(''));
    el.updateValidity();
    expect(el.validity.valueMissing).to.be.true;
  });

  it('should go back to the initial value when the form is reset', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <sl-rich-text-editor .value=${'<p>Hello</p>'} name="text"></sl-rich-text-editor>
      </form>
    `);

    el = form.querySelector('sl-rich-text-editor')!;
    type('Bye ');
    expect(new FormData(form).get('text')).to.equal('<p>Bye Hello</p>');

    form.reset();
    await el.updateComplete;

    expect(el.value).to.equal('<p>Hello</p>');
    expect(content(el)).to.have.trimmed.text('Hello');
    expect(new FormData(form).get('text')).to.equal('<p>Hello</p>');
    expect(el.dirty).to.be.false;
  });

  it('should be disabled in a disabled fieldset', async () => {
    const fieldset = await fixture<HTMLFieldSetElement>(html`
      <fieldset disabled>
        <sl-rich-text-editor .value=${'<p>Hello</p>'}></sl-rich-text-editor>
      </fieldset>
    `);

    el = fieldset.querySelector('sl-rich-text-editor')!;
    await el.updateComplete;

    expect(content(el)).to.have.attribute('contenteditable', 'false');
    expect(content(el)).to.have.attribute('aria-disabled', 'true');
    expect(toolbarButton(el, 'bold')).to.have.attribute('disabled');
    expect(el.disabled).not.to.be.true;

    fieldset.disabled = false;
    await el.updateComplete;

    expect(content(el)).to.have.attribute('contenteditable', 'true');
    expect(content(el)).not.to.have.attribute('aria-disabled');
  });

  it('should be editable in one update after it was disabled', async () => {
    el = await fixture(html`<sl-rich-text-editor disabled></sl-rich-text-editor>`);
    el.disabled = false;
    await el.updateComplete;

    expect(content(el)).to.have.attribute('contenteditable', 'true');
  });

  it('should have links that cannot be used while disabled', async () => {
    const value = '<p>Read <a href="https://example.com">this</a></p>';

    el = await fixture(html`<sl-rich-text-editor .value=${value} disabled></sl-rich-text-editor>`);

    expect(content(el).querySelector('a')).to.have.text('this');
    expect(content(el).querySelector('a')).not.to.have.attribute('href');
    expect(el.value).to.equal(value);

    el.disabled = false;
    await el.updateComplete;

    expect(content(el).querySelector('a')).to.have.attribute('href', 'https://example.com');
  });

  it('should be dirty after an edit, but not after a new value', async () => {
    el = await fixture(html`<sl-rich-text-editor></sl-rich-text-editor>`);
    el.value = '<p>Hello</p>';
    await el.updateComplete;
    expect(el.dirty).to.be.false;

    type('Bye');
    expect(el.dirty).to.be.true;
  });

  it('should show the required error after clearing the text with validate-on-blur', async () => {
    const form = await fixture<Form>(html`
      <sl-form validate-on-blur>
        <sl-rich-text-editor .value=${'<p>Hello</p>'} name="text" required></sl-rich-text-editor>
      </sl-form>
    `);
    await new Promise(resolve => setTimeout(resolve, 50));

    el = form.querySelector('sl-rich-text-editor')!;
    el.focus();
    el.view!.dispatch(
      el.view!.state.tr.setSelection(new AllSelection(el.view!.state.doc)).deleteSelection()
    );
    content(el).blur();

    await vi.waitFor(() => expect(el.showValidity).to.equal('invalid'));
  });

  it('should treat a maximum length of zero as a maximum', async () => {
    el = await fixture(html`
      <sl-rich-text-editor
        features="default character-count"
        maxlength="0"
        .value=${'<p>Hello</p>'}></sl-rich-text-editor>
    `);

    expect(el.validity.tooLong).to.be.true;
    expect(el.renderRoot.querySelector('.count')).to.have.trimmed.text('5 / 0');

    el.removeAttribute('maxlength');
    await el.updateComplete;

    expect(el.valid).to.be.true;
    expect(el.renderRoot.querySelector('.count')).to.have.trimmed.text('5');
  });

  describe('sl-change', () => {
    let button: HTMLButtonElement, calls: string[];

    beforeEach(async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div><sl-rich-text-editor></sl-rich-text-editor><button>Submit</button></div>
      `);

      calls = [];
      button = wrapper.querySelector('button')!;
      button.addEventListener('click', () => calls.push('click'));
      el = wrapper.querySelector('sl-rich-text-editor')!;
      el.addEventListener('sl-change', () => calls.push('change'));
      el.focus();
      type('Hello');
    });

    it('should come before the click on the button that gets the focus', () => {
      button.focus();
      button.click();

      expect(calls).to.deep.equal(['change', 'click']);
    });

    it('should come before the click on a button that does not get the focus', () => {
      // Like Safari does
      content(el).blur();
      button.click();

      expect(calls).to.deep.equal(['change', 'click']);
    });

    it('should not come when the focus moves to the toolbar', () => {
      toolbarButton(el, 'bold').focus();

      expect(calls).to.be.empty;
    });
  });
});
