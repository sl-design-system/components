import { LOCALE_STATUS_EVENT } from '@lit/localize';
import { type Button } from '@sl-design-system/button';
import { type Dialog } from '@sl-design-system/dialog';
import { type Form, type FormField } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { getForwardedAccessibleName } from '@sl-design-system/shared/helpers/forward-aria.js';
import { type Select } from '@sl-design-system/select';
import { type TextField } from '@sl-design-system/text-field';
import { type ToggleButton } from '@sl-design-system/toggle-button';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type TemplateResult, html } from 'lit';
import { undo, undoDepth } from 'prosemirror-history';
import { TextSelection } from 'prosemirror-state';
import { type SinonSpy, type SinonStub, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type EditorFeatureContext, defineFeature } from './features/feature.js';
import { DEFAULT_FEATURES, resolveFeatures } from './features/index.js';
import './register.js';
import { type RichTextEditor } from './rich-text-editor.js';
import { getLinkRange } from './toolbar.js';
import { normalizeHref } from './utils.js';

const toolbarLabels = (el: RichTextEditor): string[] =>
  Array.from(el.renderRoot.querySelectorAll('[data-toolbar-item]')).map(
    item =>
      item.getAttribute('aria-label') ??
      item.shadowRoot?.querySelector('button')?.getAttribute('aria-label') ??
      ''
  );

const undoDepthOf = (el: RichTextEditor): number => undoDepth(el.view!.state) as number;

const content = (el: RichTextEditor): HTMLElement =>
  el.querySelector<HTMLElement>('.sl-rich-text-editor-content')!;

// `ariaNotify()` in the shared package passes messages on after a delay
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 200));

const toolbarButton = (el: RichTextEditor, id: string): HTMLElement =>
  el.renderRoot.querySelector<HTMLElement>(`[id$="-${id}"]`) ??
  el.renderRoot
    .querySelector<HTMLElement>(`sl-icon[name$="-${id}"]`)!
    .closest<HTMLElement>('sl-toggle-button, sl-button')!;

const setCaret = (el: RichTextEditor, pos: number, to = pos): void =>
  el.view!.dispatch(
    el.view!.state.tr.setSelection(TextSelection.create(el.view!.state.doc, pos, to))
  );

/** Returns the position of the given text in the document. */
const find = (el: RichTextEditor, text: string): number => {
  let found = -1;

  el.view!.state.doc.descendants((node, pos) => {
    if (found < 0 && node.isText && node.text!.includes(text)) {
      found = pos + node.text!.indexOf(text);
    }
  });

  return found;
};

const stubTouch = (): SinonStub => {
  const original = window.matchMedia.bind(window);

  return stub(window, 'matchMedia').callsFake(query =>
    query === '(pointer: coarse)'
      ? ({
          addEventListener: () => {},
          matches: true,
          media: query,
          removeEventListener: () => {}
        } as unknown as MediaQueryList)
      : original(query)
  );
};

describe('resolveFeatures', () => {
  it('should use the default set when nothing is given', () => {
    expect([...resolveFeatures()]).to.deep.equal([...DEFAULT_FEATURES]);
    expect([...resolveFeatures('')]).to.deep.equal([...DEFAULT_FEATURES]);
  });

  it('should add and remove features left to right', () => {
    const features = resolveFeatures('default code -strike');

    expect(features.has('code')).to.be.true;
    expect(features.has('strike')).to.be.false;
    expect(features.has('bold')).to.be.true;
  });

  it('should only have the named features without default', () => {
    expect([...resolveFeatures('bold italic link')]).to.deep.equal(['bold', 'italic', 'link']);
  });

  it('should skip unknown features with a warning', () => {
    const warn = spy(console, 'warn');

    try {
      expect([...resolveFeatures('bold sparkles')]).to.deep.equal(['bold']);
      expect(warn).to.have.been.calledOnce;
    } finally {
      warn.restore();
    }
  });

  it('should explain how to get a feature with its own import', () => {
    const warn = stub(console, 'warn');

    try {
      expect([...resolveFeatures('bold checklist')]).to.deep.equal(['bold']);
      expect(warn.firstCall.args[0]).to.contain(
        '@sl-design-system/rich-text-editor/features/checklist.js'
      );
    } finally {
      warn.restore();
    }
  });

  it('should never include opt-in features in default', () => {
    expect(DEFAULT_FEATURES).not.to.include('code');
    expect(DEFAULT_FEATURES).not.to.include('character-count');
  });
});

describe('sl-rich-text-editor', () => {
  let el: RichTextEditor;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-rich-text-editor></sl-rich-text-editor>`);
    });

    it('should render the editable in light DOM', () => {
      expect(content(el)).to.exist;
      expect(content(el)).to.have.attribute('slot', 'content');
      expect(content(el)).to.have.attribute('contenteditable', 'true');
    });

    it('should give the editable the textbox role', () => {
      expect(content(el)).to.have.attribute('role', 'textbox');
      expect(content(el)).to.have.attribute('aria-multiline', 'true');
    });

    it('should have a formatting toolbar', () => {
      const toolbar = el.renderRoot.querySelector('[role="toolbar"]');

      expect(toolbar).to.exist;
      expect((toolbar as HTMLElement).ariaControlsElements).to.deep.equal([content(el)]);
    });

    it('should have a text style select', () => {
      expect(el.renderRoot.querySelector('sl-select')).to.exist;
    });

    it('should have buttons for the default features', () => {
      expect(toolbarLabels(el)).to.include.members([
        'Bold',
        'Italic',
        'Underline',
        'Strikethrough',
        'Link',
        'Bulleted list',
        'Numbered list',
        'Quote',
        'Undo',
        'Redo'
      ]);
    });

    it('should not have buttons for opt-in features', () => {
      expect(toolbarLabels(el)).not.to.include.members(['Inline code']);
      expect(toolbarLabels(el)).not.to.include('Checklist');
    });

    it('should not have a footer', () => {
      expect(el.renderRoot.querySelector('[part="footer"]')).not.to.exist;
    });

    it('should not have a value', () => {
      expect(el.value).to.equal('');
    });

    it('should be empty', () => {
      expect(el.matches(':state(empty)')).to.be.true;
    });

    it('should be valid', () => {
      expect(el.valid).to.be.true;
    });

    it('should disable undo and redo without history', () => {
      const undo = el.renderRoot.querySelector('sl-button[aria-label="Undo"], sl-button');

      expect(undo).to.have.attribute('disabled');
    });
  });

  describe('value', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-rich-text-editor
          .value=${'<p>Plants turn <strong>light energy</strong> into food.</p>'}></sl-rich-text-editor>
      `);
    });

    it('should render the value', () => {
      expect(content(el).querySelector('strong')).to.have.trimmed.text('light energy');
    });

    it('should not be empty', () => {
      expect(el.matches(':state(empty)')).to.be.false;
    });

    it('should return the value as HTML', () => {
      expect(el.value).to.equal('<p>Plants turn <strong>light energy</strong> into food.</p>');
    });

    it('should update the content when the value changes', async () => {
      el.value = '<p>Something else</p>';
      await el.updateComplete;

      expect(content(el)).to.have.trimmed.text('Something else');
    });

    it('should mark the bold button pressed when the caret is in bold text', async () => {
      const view = el.view!;
      let pos = -1;

      view.state.doc.descendants((node, p) => {
        if (pos < 0 && node.isText && node.text === 'light energy') {
          pos = p + 2;
        }
      });
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, pos)));
      await el.updateComplete;

      const bold = el.renderRoot.querySelector<HTMLElement & { pressed?: boolean }>(
        'sl-toggle-button[id$="-bold"]'
      );

      expect(bold?.pressed).to.be.true;
    });

    it('should drop content a missing feature needs, but keep its text', async () => {
      el.features = 'italic';
      await el.updateComplete;

      expect(content(el).querySelector('strong')).not.to.exist;
      expect(el.value).to.equal('<p>Plants turn light energy into food.</p>');
    });
  });

  describe('focus and change events', () => {
    let onBlur: SinonSpy, onChange: SinonSpy, outside: HTMLButtonElement;

    const frame = (): Promise<unknown> => new Promise(resolve => requestAnimationFrame(resolve));

    const leave = async (): Promise<void> => {
      outside.focus();
      await frame();
      await frame();
    };

    beforeEach(async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <sl-rich-text-editor .value=${'<p>Hello</p>'}></sl-rich-text-editor>
          <button>Outside</button>
        </div>
      `);

      el = wrapper.querySelector('sl-rich-text-editor')!;
      outside = wrapper.querySelector('button')!;

      onBlur = spy();
      onChange = spy();
      el.addEventListener('sl-blur', onBlur);
      el.addEventListener('sl-change', onChange);
    });

    it('should not emit sl-change when nothing was edited', async () => {
      el.focus();
      await leave();

      expect(onBlur).to.have.been.calledOnce;
      expect(onChange).not.to.have.been.called;
      expect(el.dirty).not.to.be.true;
    });

    it('should not emit sl-change when the value was set from code', async () => {
      el.value = '<p>From code</p>';
      await el.updateComplete;

      el.focus();
      await leave();

      expect(onChange).not.to.have.been.called;
    });

    it('should emit sl-change once for an edit', async () => {
      el.focus();
      el.view!.dispatch(el.view!.state.tr.insertText('Oh! ', 1));
      await leave();

      expect(onChange).to.have.been.calledOnce;
      expect(onChange.lastCall.firstArg).to.have.property('detail', '<p>Oh! Hello</p>');
      expect(el.dirty).to.be.true;

      el.focus();
      await leave();

      expect(onChange).to.have.been.calledOnce;
    });

    it('should emit sl-change when an edit is reverted after it was emitted', async () => {
      el.focus();
      el.view!.dispatch(el.view!.state.tr.insertText('Oh! ', 1));
      await leave();

      el.focus();
      el.view!.dispatch(el.view!.state.tr.delete(1, 5));
      await leave();

      expect(onChange).to.have.been.calledTwice;
      expect(onChange.lastCall.firstArg).to.have.property('detail', '<p>Hello</p>');
    });

    it('should emit when the focus leaves from the toolbar', async () => {
      el.focus();
      el.view!.dispatch(el.view!.state.tr.insertText('Oh! ', 1));
      el.renderRoot.querySelector<HTMLElement>('sl-toggle-button')!.focus();
      await frame();
      await frame();

      expect(onBlur).not.to.have.been.called;
      expect(onChange).not.to.have.been.called;

      await leave();

      expect(onBlur).to.have.been.calledOnce;
      expect(onChange).to.have.been.calledOnce;
    });
  });

  describe('focus styles', () => {
    let slot: HTMLSlotElement;

    const colors = (): string[] => {
      const { borderColor, outlineColor } = getComputedStyle(slot);

      return [borderColor, outlineColor];
    };

    beforeEach(async () => {
      el = await fixture(html`<sl-rich-text-editor></sl-rich-text-editor>`);
      slot = el.renderRoot.querySelector<HTMLSlotElement>('slot[name="content"]')!;
    });

    it('should show around the text only', () => {
      const [borderColor, outlineColor] = colors();

      el.focus();

      expect(content(el).matches(':focus-visible')).to.be.true;
      expect(colors()[0]).not.to.equal(borderColor);
      expect(colors()[1]).not.to.equal(outlineColor);
      expect(getComputedStyle(el).outlineStyle).to.equal('none');
    });

    it('should not show around the text while the toolbar has focus', () => {
      const before = colors();

      el.renderRoot.querySelector<HTMLElement>('sl-toggle-button')!.focus();

      expect(el.matches(':focus-within')).to.be.true;
      expect(colors()).to.deep.equal(before);
    });
  });

  describe('features', () => {
    it('should still work after moving it in the DOM', async () => {
      const wrapper = await fixture<HTMLElement>(
        html`<div><sl-rich-text-editor .value=${'<p>Hello</p>'}></sl-rich-text-editor></div>`
      );

      el = wrapper.querySelector('sl-rich-text-editor')!;
      el.remove();
      wrapper.append(el);
      await el.updateComplete;

      expect(content(el)).to.have.attribute('contenteditable', 'true');
      expect(content(el)).to.have.trimmed.text('Hello');
    });

    it('should only show the toolbar buttons for the given features', async () => {
      el = await fixture(html`<sl-rich-text-editor features="bold italic"></sl-rich-text-editor>`);

      expect(toolbarLabels(el)).to.deep.equal(['Bold', 'Italic']);
      expect(el.renderRoot.querySelector('sl-select')).not.to.exist;
    });

    it('should show a character count with the character-count feature', async () => {
      el = await fixture(html`
        <sl-rich-text-editor
          features="default character-count"
          maxlength="10"
          .value=${'<p>Hello</p>'}></sl-rich-text-editor>
      `);

      expect(el.renderRoot.querySelector('.count')).to.have.trimmed.text('5 / 10');
    });

    it('should be invalid when over the maximum length', async () => {
      el = await fixture(html`
        <sl-rich-text-editor
          features="default character-count"
          maxlength="3"
          .value=${'<p>Hello</p>'}></sl-rich-text-editor>
      `);

      expect(el.valid).to.be.false;
      expect(el.validity.tooLong).to.be.true;
    });

    it('should report whether it has a feature', async () => {
      el = await fixture(
        html`<sl-rich-text-editor features="default character-count"></sl-rich-text-editor>`
      );

      expect(el.hasFeature('character-count')).to.be.true;
      expect(el.hasFeature('code')).to.be.false;
    });
  });

  describe('states', () => {
    beforeEach(async () => {
      el = await fixture(
        html`<sl-rich-text-editor .value=${'<p>Nice structure.</p>'}></sl-rich-text-editor>`
      );
    });

    it('should hide the toolbar when read-only', async () => {
      el.readonly = true;
      await el.updateComplete;

      expect(el.renderRoot.querySelector('[role="toolbar"]')).not.to.exist;
      expect(content(el)).to.have.attribute('contenteditable', 'false');
      expect(content(el)).to.have.attribute('role', 'group');
    });

    it('should disable the toolbar and editable when disabled', async () => {
      el.disabled = true;
      await el.updateComplete;

      const items = Array.from(el.renderRoot.querySelectorAll('[data-toolbar-item]'));

      expect(items.every(item => item.hasAttribute('disabled'))).to.be.true;
      expect(content(el)).to.have.attribute('contenteditable', 'false');
      expect(content(el)).to.have.attribute('aria-disabled', 'true');
    });

    it('should be invalid when required and empty', async () => {
      el.required = true;
      el.value = '';
      await el.updateComplete;

      expect(el.valid).to.be.false;
      expect(el.validity.valueMissing).to.be.true;
      expect(content(el)).to.have.attribute('aria-required', 'true');
    });

    it('should mark the editable invalid after reporting validity', async () => {
      el.required = true;
      el.value = '';
      await el.updateComplete;

      el.reportValidity();
      await el.updateComplete;

      expect(el).to.have.attribute('show-validity', 'invalid');
      expect(content(el)).to.have.attribute('aria-invalid', 'true');
    });

    it('should show the placeholder when empty', async () => {
      el.placeholder = 'Write your feedback…';
      el.value = '';
      await el.updateComplete;

      expect(content(el).querySelector('.placeholder')).to.have.attribute(
        'data-placeholder',
        'Write your feedback…'
      );
      expect(el.value).to.equal('');
    });
  });

  describe('rows', () => {
    const visibleRows = (): number => {
      const { blockSize, lineHeight } = getComputedStyle(content(el));

      return parseFloat(blockSize) / parseFloat(lineHeight);
    };

    beforeEach(async () => {
      el = await fixture(html`<sl-rich-text-editor></sl-rich-text-editor>`);
    });

    it('should show 6 rows by default', () => {
      expect(visibleRows()).to.be.closeTo(6, 0.05);
    });

    it('should show the number of rows', async () => {
      el.setAttribute('rows', '3');
      await el.updateComplete;

      expect(el.rows).to.equal(3);
      expect(visibleRows()).to.be.closeTo(3, 0.05);
    });

    it('should grow when the text needs more rows', async () => {
      el.rows = 2;
      el.value = '<p>Text</p>'.repeat(5);
      await el.updateComplete;

      expect(visibleRows()).to.be.greaterThan(5);
    });

    it('should go back to the default when the number of rows is removed or not valid', async () => {
      for (const rows of [undefined, 0, -1, NaN]) {
        el.rows = 3;
        await el.updateComplete;

        el.rows = rows;
        await el.updateComplete;

        expect(visibleRows()).to.be.closeTo(6, 0.05);
      }
    });

    it('should not use the number of rows in full screen', async () => {
      el.allowFullscreen = true;
      el.rows = 40;
      await el.updateComplete;
      await el.enterFullscreen();

      expect(visibleRows()).to.be.closeTo(6, 0.05);

      await el.exitFullscreen();

      expect(visibleRows()).to.be.closeTo(40, 0.05);
    });
  });

  describe('touch', () => {
    let matchMedia: SinonStub;

    beforeEach(async () => {
      const original = window.matchMedia.bind(window);

      // Pretend to be a phone: a coarse pointer
      matchMedia = stub(window, 'matchMedia').callsFake(query =>
        query === '(pointer: coarse)'
          ? ({
              matches: true,
              media: query,
              addEventListener: () => {},
              removeEventListener: () => {}
            } as unknown as MediaQueryList)
          : original(query)
      );

      el = await fixture(html`
        <sl-rich-text-editor
          features="default character-count"
          .value=${'<ul><li><p>Light absorption</p></li></ul><p>Plants turn light into energy.</p>'}></sl-rich-text-editor>
      `);
    });

    afterEach(() => matchMedia.restore());

    const focusEditor = async (): Promise<void> => {
      content(el).focus();
      await el.updateComplete;
    };

    it('should not show a toolbar at rest', () => {
      expect(el.renderRoot.querySelector('[role="toolbar"]')).not.to.exist;
      expect(el.matches(':state(docked)')).to.be.false;
    });

    it('should dock the toolbar while editing', async () => {
      await focusEditor();

      expect(el.matches(':state(docked)')).to.be.true;
      expect(el.renderRoot.querySelector('[role="toolbar"]')).to.exist;
      expect(getComputedStyle(el.renderRoot.querySelector('[role="toolbar"]')!).position).to.equal(
        'fixed'
      );
    });

    it('should hide the footer while docked', async () => {
      expect(el.renderRoot.querySelector('[part="footer"]')).to.exist;

      await focusEditor();

      expect(el.renderRoot.querySelector('[part="footer"]')).not.to.exist;
    });

    it('should leave the text style select out of the docked toolbar', async () => {
      await focusEditor();

      expect(el.renderRoot.querySelector('sl-select')).not.to.exist;
    });

    it('should not show tooltips on touch', async () => {
      await focusEditor();

      const items = Array.from(el.renderRoot.querySelectorAll('[data-toolbar-item]'));

      expect(items.length).to.be.greaterThan(0);
      expect(items.some(item => item.hasAttribute('tooltip'))).to.be.false;
    });

    it('should put the list buttons first when the caret is in a list', async () => {
      await focusEditor();
      el.view!.dispatch(
        el.view!.state.tr.setSelection(TextSelection.create(el.view!.state.doc, 4))
      );
      await el.updateComplete;

      expect(toolbarLabels(el)[0]).to.equal('Bulleted list');
    });

    it('should keep the default order outside a list', async () => {
      await focusEditor();

      const end = el.view!.state.doc.content.size - 1;
      el.view!.dispatch(
        el.view!.state.tr.setSelection(TextSelection.create(el.view!.state.doc, end))
      );
      await el.updateComplete;

      expect(toolbarLabels(el)[0]).to.equal('Bold');
    });

    it('should keep the toolbar docked when entering full screen', async () => {
      await el.enterFullscreen();
      // Losing focus is handled in the next frame.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await el.updateComplete;

      expect(el.matches(':state(docked)')).to.be.true;
      expect(el.renderRoot.querySelector('dialog [role="toolbar"]')).to.exist;
    });

    it('should let the user scroll away from the caret', async () => {
      el.value = '<p>Line</p>'.repeat(100);
      await focusEditor();
      setCaret(el, el.view!.state.doc.content.size - 1);
      await el.updateComplete;
      await vi.waitFor(() => expect(window.scrollY).to.be.greaterThan(500));

      window.dispatchEvent(new Event('touchmove'));
      window.scrollTo(0, 0);
      window.visualViewport!.dispatchEvent(new Event('scroll'));
      expect(window.scrollY).to.equal(0);

      // Typing goes back to the caret
      el.view!.dispatch(el.view!.state.tr.insertText('!'));
      await el.updateComplete;
      expect(window.scrollY).to.be.greaterThan(500);
    });

    it('should keep the caret above the keyboard when the browser scrolls', async () => {
      el.value = '<p>Line</p>'.repeat(100);
      await focusEditor();
      setCaret(el, el.view!.state.doc.content.size - 1);
      await el.updateComplete;

      window.scrollTo(0, 0);
      window.visualViewport!.dispatchEvent(new Event('scroll'));

      expect(window.scrollY).to.be.greaterThan(500);
    });

    it('should hide the keyboard with the hide keyboard button', async () => {
      await focusEditor();

      const button = el.renderRoot.querySelector<HTMLElement>('.hide-keyboard');
      expect(button).to.exist;

      button!.click();
      await new Promise(resolve => requestAnimationFrame(resolve));
      await el.updateComplete;

      expect(document.activeElement).not.to.equal(content(el));
      expect(el.matches(':state(docked)')).to.be.false;
    });
  });

  describe('toolbar keyboard', () => {
    const focused = (): Element | null => {
      let element = document.activeElement;

      while (element?.shadowRoot?.activeElement) {
        element = element.shadowRoot.activeElement;
      }

      return element;
    };

    const item = (label: string): HTMLElement =>
      Array.from(el.renderRoot.querySelectorAll<HTMLElement>('[data-toolbar-item]')).find(
        (_, i) => toolbarLabels(el)[i] === label
      )!;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-rich-text-editor features="bold italic history" .value=${'<p>Hello</p>'}>
          <button slot="toolbar-end">Custom</button>
        </sl-rich-text-editor>
      `);
    });

    it('should have a single Tab stop', () => {
      expect(item('Bold').tabIndex).to.equal(0);
      expect(item('Italic').tabIndex).to.equal(-1);
      expect(el.querySelector('button')!.tabIndex).to.equal(-1);
    });

    it('should move with the arrow keys, Home and End, and remember the last button', async () => {
      item('Bold').focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(item('Italic').matches(':focus-within')).to.be.true;
      expect(item('Italic').tabIndex).to.equal(0);
      expect(item('Bold').tabIndex).to.equal(-1);

      await userEvent.keyboard('{End}');
      expect(focused()).to.equal(el.querySelector('button'));

      await userEvent.keyboard('{ArrowRight}');
      expect(item('Bold').matches(':focus-within')).to.be.true;

      await userEvent.keyboard('{Tab}');
      expect(focused()).to.equal(content(el));
    });

    it('should go to the toolbar with Alt+F10, and back with Escape', async () => {
      el.focus();
      await userEvent.keyboard('{Alt>}{F10}{/Alt}');
      expect(item('Bold').matches(':focus-within')).to.be.true;

      // The first Escape can go to the tooltip of the button.
      await userEvent.keyboard('{Escape}{Escape}');
      expect(focused()).to.equal(content(el));
    });

    it('should include the text style select, and leave the arrow keys to its open list', async () => {
      el.features = 'headings bold';
      await el.updateComplete;

      const select = el.renderRoot.querySelector('sl-select')!;

      expect(select.button.tabIndex).to.equal(0);
      expect(item('Bold').tabIndex).to.equal(-1);

      select.button.focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard('{ArrowRight}');
      expect(item('Bold').matches(':focus-within')).to.be.false;

      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{ArrowRight}');
      expect(item('Bold').matches(':focus-within')).to.be.true;
    });
  });

  describe('read-only text', () => {
    it('should be a group that can get focus', async () => {
      el = await fixture(html`
        <sl-rich-text-editor
          placeholder="Text"
          readonly
          required
          .value=${'<p>Hello</p>'}></sl-rich-text-editor>
      `);

      // A group doesn't support these.
      ['multiline', 'placeholder', 'readonly', 'required'].forEach(name =>
        expect(content(el)).not.to.have.attribute(`aria-${name}`)
      );
      expect(content(el)).to.have.attribute('role', 'group');

      el.focus();

      expect(document.activeElement).to.equal(content(el));

      el.readonly = false;
      await el.updateComplete;
      expect(content(el)).not.to.have.attribute('tabindex');
      expect(content(el)).to.have.attribute('role', 'textbox');

      el.readonly = el.disabled = true;
      await el.updateComplete;
      expect(content(el)).not.to.have.attribute('tabindex');
    });
  });

  describe('character count announcements', () => {
    it('should only announce the count near and over the maximum', async () => {
      const ariaNotify = spy(document, 'ariaNotify'),
        messages = () => ariaNotify.args.map(([message]) => message);

      el = await fixture(html`
        <sl-rich-text-editor features="character-count" maxlength="10"></sl-rich-text-editor>
      `);

      try {
        el.focus();
        await userEvent.keyboard('12345678');
        await waitForAnnouncement();
        expect(messages()).to.deep.equal([]);

        await userEvent.keyboard('9');
        await waitForAnnouncement();
        expect(messages()).to.deep.equal(['1 character remaining']);

        await userEvent.keyboard('01');
        await waitForAnnouncement();
        expect(messages()).to.deep.equal(['1 character remaining', '1 character too many']);
      } finally {
        ariaNotify.restore();
      }
    });
  });

  describe('link popover', () => {
    const button = (): ToggleButton =>
      el.renderRoot.querySelector<ToggleButton>('sl-toggle-button[id$="-link"]')!;

    const setCaret = async (pos: number): Promise<void> => {
      el.focus();
      el.view!.dispatch(
        el.view!.state.tr.setSelection(TextSelection.create(el.view!.state.doc, pos))
      );
      await el.updateComplete;
    };

    const isOpen = (): boolean => !!el.linkPopover?.matches(':popover-open');

    const open = async (): Promise<void> => {
      button().click();
      await vi.waitFor(
        () => expect(el.linkPopover?.querySelector('input')?.matches(':focus')).to.be.true
      );
    };

    beforeEach(async () => {
      el = await fixture(html`
        <sl-rich-text-editor
          .value=${'<p>Read <a href="https://example.com/4-2">chapter 4.2</a> first.</p>'}></sl-rich-text-editor>
      `);
    });

    it('should remove the whole link the caret is in', async () => {
      await setCaret(9);
      expect(button().pressed).to.be.true;

      button().click();
      await el.updateComplete;

      expect(el.value).to.equal('<p>Read chapter 4.2 first.</p>');
      expect(button().pressed).to.be.false;
    });

    it('should edit the whole link the caret is in', async () => {
      await setCaret(9);
      await userEvent.keyboard(
        /Mac/.test(navigator.platform) ? '{Meta>}k{/Meta}' : '{Control>}k{/Control}'
      );
      await vi.waitFor(() => expect(isOpen()).to.be.true);
      await vi.waitFor(
        () => expect(el.linkPopover?.querySelector('input')?.matches(':focus')).to.be.true
      );
      expect(el.linkPopover?.querySelector('input')).to.have.value('https://example.com/4-2');

      await userEvent.fill(el.linkPopover!.querySelector('input')!, 'https://example.com/5');
      await userEvent.keyboard('{Enter}');

      expect(el.value).to.equal(
        '<p>Read <a href="https://example.com/5">chapter 4.2</a> first.</p>'
      );
    });

    it('should insert an address once, and complete it', async () => {
      await setCaret(1);
      await open();
      await userEvent.keyboard('example.org{Enter}');

      expect(el.value).to.match(
        /^<p><a href="https:\/\/example.org">https:\/\/example.org<\/a>Read /
      );
    });

    it('should return to the text after Escape, with the button not pressed', async () => {
      await setCaret(1);
      await open();
      expect(button().pressed).to.be.false;

      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(document.activeElement).to.equal(content(el)));
      expect(isOpen()).to.be.false;
    });
  });

  describe('link popover while the text changes', () => {
    const open = async (from: number, to: number): Promise<void> => {
      el.focus();
      setCaret(el, from, to);
      await el.updateComplete;
      toolbarButton(el, 'link').click();
      await vi.waitFor(
        () => expect(el.linkPopover?.querySelector('input')?.matches(':focus')).to.be.true
      );
    };

    beforeEach(async () => {
      el = await fixture(html`
        <sl-rich-text-editor .value=${'<p>One two three four</p>'}></sl-rich-text-editor>
      `);
    });

    it('should link the same words after text is added before them', async () => {
      await open(9, 19);
      el.view!.dispatch(el.view!.state.tr.insertText('Zero ', 1));
      await userEvent.keyboard('example.com{Enter}');

      expect(el.value).to.equal('<p>Zero One two <a href="https://example.com">three four</a></p>');
    });

    it('should add an address at the same place after text is added there', async () => {
      await open(1, 1);
      el.view!.dispatch(el.view!.state.tr.insertText('Zero ', 1));
      await userEvent.keyboard('example.com{Enter}');

      expect(el.value).to.equal(
        '<p>Zero <a href="https://example.com">https://example.com</a>One two three four</p>'
      );
    });

    it('should close when there is a new value', async () => {
      await open(9, 19);
      el.value = '<p>Short</p>';
      await el.updateComplete;

      expect(el.linkPopover?.matches(':popover-open')).to.be.false;
      expect(el.value).to.equal('<p>Short</p>');
    });
  });

  describe('normalizeHref', () => {
    it('should complete addresses without a scheme', () => {
      expect(normalizeHref(' example.com ')).to.equal('https://example.com');
      expect(normalizeHref('www.example.com/a?b#c')).to.equal('https://www.example.com/a?b#c');
      expect(normalizeHref('noor@example.com')).to.equal('mailto:noor@example.com');
    });

    it('should keep other addresses', () => {
      [
        '',
        'https://example.com',
        '/lessons/1',
        '#steps',
        'mailto:a@example.com',
        'tel:112'
      ].forEach(href => expect(normalizeHref(href)).to.equal(href));
    });
  });

  describe('link sheet', () => {
    let matchMedia: SinonStub;

    const coarsePointer = (): SinonStub => {
      const original = window.matchMedia.bind(window);

      return stub(window, 'matchMedia').callsFake(query =>
        query === '(pointer: coarse)'
          ? ({
              matches: true,
              media: query,
              addEventListener: () => {},
              removeEventListener: () => {}
            } as unknown as MediaQueryList)
          : original(query)
      );
    };

    const sheet = (): Dialog => el.renderRoot.querySelector<Dialog>('sl-dialog.link-sheet')!;

    const field = (name: 'text' | 'url'): TextField =>
      el.renderRoot.querySelector<TextField>(`.link-${name}`)!;

    const openSheetAt = async (pos: number): Promise<void> => {
      content(el).focus();
      el.view!.dispatch(
        el.view!.state.tr.setSelection(TextSelection.create(el.view!.state.doc, pos))
      );
      await el.updateComplete;

      el.renderRoot.querySelector<HTMLElement>('sl-toggle-button[id$="-link"]')!.click();
      await el.updateComplete;
    };

    beforeEach(async () => {
      matchMedia = coarsePointer();

      el = await fixture(html`
        <sl-rich-text-editor
          .value=${'<p>Read <a href="https://example.com/4-2">chapter 4.2</a> first.</p>'}></sl-rich-text-editor>
      `);
    });

    afterEach(() => matchMedia.restore());

    it('should use a sheet instead of the popover on touch', () => {
      expect(sheet()).to.exist;
      expect(el.renderRoot.querySelector('sl-popover')).not.to.exist;
    });

    it('should edit the whole link the caret is in', async () => {
      await openSheetAt(9);

      expect(sheet().renderRoot.querySelector('dialog')?.open).to.be.true;
      expect(sheet()).to.contain.text('Edit link');
      expect(field('text').value).to.equal('chapter 4.2');
      expect(field('url').value).to.equal('https://example.com/4-2');
      expect(sheet().querySelector('sl-button.link-remove')).to.exist;
    });

    it('should apply the new text and address', async () => {
      await openSheetAt(9);

      field('text').value = 'chapter 4.3';
      field('url').value = 'https://example.com/4-3';
      sheet().querySelector<HTMLElement>('sl-button.link-apply')!.click();
      await el.updateComplete;

      expect(el.value).to.equal(
        '<p>Read <a href="https://example.com/4-3">chapter 4.3</a> first.</p>'
      );
    });

    it('should not show what was typed the last time', async () => {
      await openSheetAt(2);
      await userEvent.fill(field('text').querySelector('input')!, 'label');
      await userEvent.fill(field('url').querySelector('input')!, 'https://a.example');
      sheet().querySelector<HTMLElement>('sl-button.link-cancel')!.click();
      await vi.waitFor(() => expect(sheet().dialog?.open).to.be.false);

      await openSheetAt(3);

      expect(field('text').value).to.equal('');
      expect(field('url').value).to.equal('');
      expect(field('url').querySelector('input')).to.have.value('');
    });

    it('should keep what is typed when the editor updates', async () => {
      await openSheetAt(2);
      await userEvent.fill(field('text').querySelector('input')!, 'label');
      el.requestUpdate();
      await el.updateComplete;

      expect(field('text').value).to.equal('label');
    });

    it('should keep the formatting of the link when its text changes', async () => {
      el.value = '<p>Read <a href="https://a.nl"><strong>chapter</strong></a></p>';
      await openSheetAt(9);
      field('text').value = 'section';
      sheet().querySelector<HTMLElement>('sl-button.link-apply')!.click();

      expect(content(el).querySelector('strong')).to.have.text('section');
      expect(content(el).querySelector('a')).to.have.text('section');
    });

    it('should not take over the formatting before the link', async () => {
      el.value = '<p><strong>Read </strong><a href="https://a.nl">chapter</a></p>';
      await openSheetAt(9);
      field('text').value = 'section';
      sheet().querySelector<HTMLElement>('sl-button.link-apply')!.click();

      expect(el.value).to.equal('<p><strong>Read </strong><a href="https://a.nl">section</a></p>');
    });

    it('should close when there is a new value', async () => {
      await openSheetAt(9);
      el.value = '<p>Short</p>';

      await vi.waitFor(() => expect(sheet().dialog?.open).to.be.false);
      expect(el.value).to.equal('<p>Short</p>');
    });

    it('should remove the link but keep its text', async () => {
      await openSheetAt(9);

      sheet().querySelector<HTMLElement>('sl-button.link-remove')!.click();
      await el.updateComplete;

      expect(el.value).to.equal('<p>Read chapter 4.2 first.</p>');
    });

    it('should add a link without a remove button outside a link', async () => {
      await openSheetAt(2);

      expect(sheet()).to.contain.text('Add link');
      expect(field('text').value).to.equal('');
      expect(sheet().querySelector('sl-button.link-remove')).not.to.exist;
    });

    it('should leave the content alone when cancelled', async () => {
      await openSheetAt(9);

      field('url').value = 'https://example.com/other';
      sheet().querySelector<HTMLElement>('sl-button.link-cancel')!.click();
      await el.updateComplete;

      expect(el.value).to.equal(
        '<p>Read <a href="https://example.com/4-2">chapter 4.2</a> first.</p>'
      );
    });

    [2, 9].forEach(pos => {
      it(`should focus the address when opened at position ${pos}`, async () => {
        await openSheetAt(pos);

        await vi.waitFor(() => expect(field('url').matches(':focus-within')).to.be.true);
      });
    });

    it('should show Cancel as an icon button in the header on phones', async () => {
      await page.viewport(390, 844);

      try {
        await openSheetAt(9);

        await vi.waitFor(() => {
          const cancel = sheet().renderRoot.querySelector<Button>('sl-button.sl-cancel')!;

          expect(cancel).to.exist;
          expect(getForwardedAccessibleName(cancel)).to.equal('Cancel');
        });

        sheet().renderRoot.querySelector<HTMLElement>('sl-button.sl-cancel')!.click();

        await vi.waitFor(() => expect(sheet().dialog?.open).to.be.false);
      } finally {
        await page.viewport(1024, 768);
      }
    });

    it('should not let the cancel and close events leave the editor', async () => {
      const onCancel = spy(),
        onClose = spy(),
        closed = new Promise(resolve => {
          sheet().addEventListener('sl-close', resolve);
        });

      el.addEventListener('sl-cancel', onCancel);
      el.addEventListener('sl-close', onClose);

      await openSheetAt(9);
      sheet().requestClose();
      await closed;

      expect(onCancel).not.to.have.been.called;
      expect(onClose).not.to.have.been.called;
    });

    ['link-cancel', 'link-apply', 'link-remove'].forEach(button => {
      it(`should close the sheet and return to the text after ${button}`, async () => {
        await openSheetAt(9);

        sheet().querySelector<HTMLElement>(`sl-button.${button}`)!.click();

        await vi.waitFor(() => expect(sheet().dialog?.open).to.be.false);
        await vi.waitFor(() => expect(document.activeElement).to.equal(content(el)));
      });
    });

    it('should ignore Apply while the sheet is closing after a cancel', async () => {
      await openSheetAt(9);

      const apply = sheet().querySelector<HTMLElement>('sl-button.link-apply')!;

      field('text').value = 'something else';
      sheet().requestClose();
      apply.click();
      await el.updateComplete;

      expect(el.value).to.contain('chapter 4.2');
    });

    it('should keep the sheet fields out of a surrounding form', async () => {
      const form = await fixture<Form>(html`
        <sl-form><sl-rich-text-editor name="description"></sl-rich-text-editor></sl-form>
      `);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(form.controls).to.have.length(1);
    });
  });

  describe('full screen', () => {
    let matchMedia: SinonStub;

    beforeEach(async () => {
      const original = window.matchMedia.bind(window);

      matchMedia = stub(window, 'matchMedia').callsFake(query =>
        query === '(pointer: coarse)'
          ? ({
              matches: true,
              media: query,
              addEventListener: () => {},
              removeEventListener: () => {}
            } as unknown as MediaQueryList)
          : original(query)
      );

      el = await fixture(html`
        <sl-rich-text-editor
          aria-label="Description"
          .value=${'<p>Read chapter 4.2.</p>'}></sl-rich-text-editor>
      `);
    });

    afterEach(() => matchMedia.restore());

    const dialog = (): HTMLDialogElement | null =>
      el.renderRoot.querySelector<HTMLDialogElement>('dialog.fullscreen');

    it('should show a full-screen button at rest on touch', () => {
      const button = el.renderRoot.querySelector('sl-button.enter-fullscreen');

      expect(button).to.exist;
      // sl-button forwards its aria-label to the native button inside it
      expect(button!.shadowRoot!.querySelector('button')).to.have.attribute(
        'aria-label',
        'Edit Description full screen'
      );
    });

    it('should not show a full-screen button on desktop unless allowed', async () => {
      matchMedia.restore();
      el = await fixture(html`<sl-rich-text-editor></sl-rich-text-editor>`);

      expect(el.renderRoot.querySelector('sl-button.enter-fullscreen')).not.to.exist;

      el.setAttribute('allow-fullscreen', '');
      await el.updateComplete;

      expect(el.renderRoot.querySelector('sl-button.enter-fullscreen-toolbar')).to.exist;
      matchMedia = stub(window, 'matchMedia').callThrough();
    });

    it('should not cover the toolbar with the full-screen button on desktop', async () => {
      matchMedia.restore();
      matchMedia = stub(window, 'matchMedia').callThrough();

      const wrapper = await fixture<HTMLElement>(html`
        <div><sl-rich-text-editor allow-fullscreen></sl-rich-text-editor></div>
      `);

      el = wrapper.querySelector('sl-rich-text-editor')!;

      const button = el.renderRoot
        .querySelector('sl-icon[name="far-up-right-and-down-left-from-center"]')!
        .closest('sl-button')!;

      // The buttons only have a size once they are rendered
      await vi.waitFor(() => expect(button.getBoundingClientRect().width).to.be.greaterThan(20));
      expect(toolbarLabels(el)).not.to.be.empty;

      for (let width = 360; width <= 900; width += 20) {
        wrapper.style.inlineSize = `${width}px`;

        const { bottom, left, right, top } = button.getBoundingClientRect(),
          covered = Array.from(el.renderRoot.querySelectorAll('[data-toolbar-item]'))
            .map(item => item.getBoundingClientRect())
            .filter(
              item =>
                item.left < right - 1 &&
                item.right > left + 1 &&
                item.top < bottom - 1 &&
                item.bottom > top + 1
            );

        expect(covered, `${width}px wide`).to.be.empty;
      }
    });

    it('should open full screen with the same editable', async () => {
      const onEnter = spy(),
        editable = content(el);

      el.addEventListener('sl-enter-fullscreen', onEnter);
      el.renderRoot.querySelector<HTMLElement>('sl-button.enter-fullscreen')!.click();
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(el.matches(':state(fullscreen)')).to.be.true;
      expect(dialog()?.open).to.be.true;
      expect(dialog()).to.contain.text('Description');
      expect(content(el)).to.equal(editable);
      expect(dialog()!.querySelector('slot[name="content"]')).to.exist;
      expect(onEnter).to.have.been.calledOnce;
    });

    it('should keep the undo history in full screen', async () => {
      el.view!.dispatch(el.view!.state.tr.insertText('!', 1));
      await el.enterFullscreen();

      expect(el.renderRoot.querySelector('sl-button[aria-label="Undo"]')).to.exist;
      expect(undoDepthOf(el)).to.equal(1);
    });

    it('should return to the form with Done', async () => {
      const onExit = spy();

      el.addEventListener('sl-exit-fullscreen', onExit);
      await el.enterFullscreen();
      dialog()!.querySelector<HTMLElement>('.fullscreen-done')!.click();
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(el.matches(':state(fullscreen)')).to.be.false;
      expect(dialog()).not.to.exist;
      expect(el.renderRoot.querySelector('slot[name="content"]')?.parentNode).to.equal(
        el.renderRoot
      );
      expect(onExit).to.have.been.calledOnce;
    });

    it('should return to the form on Escape', async () => {
      await el.enterFullscreen();
      dialog()!.dispatchEvent(new Event('cancel', { cancelable: true }));
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(el.matches(':state(fullscreen)')).to.be.false;
    });

    it('should be back in the form after it was removed while full screen', async () => {
      const parent = el.parentElement!;

      await el.enterFullscreen();
      el.remove();
      parent.append(el);
      await el.updateComplete;

      expect(el.fullscreen).to.be.false;
      expect(dialog()).not.to.exist;
      expect(content(el).getBoundingClientRect().height).to.be.greaterThan(0);

      await el.enterFullscreen();
      expect(dialog()?.matches(':modal')).to.be.true;
    });

    it('should not open full screen when read-only', async () => {
      el.readonly = true;
      await el.updateComplete;
      await el.enterFullscreen();

      expect(el.matches(':state(fullscreen)')).to.be.false;
      expect(el.renderRoot.querySelector('sl-button.enter-fullscreen')).not.to.exist;
    });
  });

  describe('form', () => {
    let form: Form;

    beforeEach(async () => {
      form = await fixture(html`
        <sl-form>
          <sl-rich-text-editor name="description" .value=${'<p>Hello</p>'}></sl-rich-text-editor>
        </sl-form>
      `);
      el = form.querySelector('sl-rich-text-editor')!;

      // The form registers its controls in the next animation frame
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should register only the editor with the form, not its toolbar controls', () => {
      expect(form.controls).to.have.length(1);
      expect(form.controls[0]).to.equal(el);
    });

    it('should add its value to the form value', () => {
      expect(form.value).to.deep.equal({ description: '<p>Hello</p>' });
    });
  });
});

describe('undo', () => {
  let el: RichTextEditor;

  const undoAll = (): void => {
    while (undo(el.view!.state, el.view!.dispatch)) {
      // Keep going until there is nothing left to undo.
    }
  };

  beforeEach(async () => {
    el = await fixture(html`<sl-rich-text-editor></sl-rich-text-editor>`);
  });

  it('should not undo a value that is set from code', async () => {
    el.value = '<p>Loaded</p>';
    await el.updateComplete;

    expect(toolbarButton(el, 'arrow-rotate-left')).to.have.attribute('disabled');

    el.view!.dispatch(el.view!.state.tr.insertText('X', 1));
    expect(el.value).to.equal('<p>XLoaded</p>');

    undoAll();
    expect(el.value).to.equal('<p>Loaded</p>');
  });

  it('should not undo changes from before a new value', async () => {
    el.view!.dispatch(el.view!.state.tr.insertText('First', 1));
    expect(undoDepthOf(el)).to.equal(1);

    el.value = '<p>Second</p>';
    await el.updateComplete;
    undoAll();

    expect(undoDepthOf(el)).to.equal(0);
    expect(el.value).to.equal('<p>Second</p>');
  });

  it('should keep the history when the value is set to what it already is', () => {
    el.view!.dispatch(el.view!.state.tr.insertText('First', 1));
    el.value = '<p>First</p>';

    expect(undoDepthOf(el)).to.equal(1);
  });
});

describe('text style', () => {
  let el: RichTextEditor;

  const select = (): Select => el.renderRoot.querySelector<Select>('sl-select.block-type')!;

  it('should go back to the style of the text when it cannot change', async () => {
    el = await fixture(html`
      <sl-rich-text-editor .value=${'<ul><li><p>Item</p></li></ul>'}></sl-rich-text-editor>
    `);
    setCaret(el, find(el, 'Item'));
    await el.updateComplete;

    // What the select does when the user picks an option
    select().value = 'h2';
    select().dispatchEvent(new CustomEvent('sl-change', { bubbles: true, detail: 'h2' }));
    await el.updateComplete;

    expect(el.value).to.equal('<ul><li><p>Item</p></li></ul>');
    expect(select().value).to.equal('p');
  });

  it('should change other heading levels to the ones it offers', async () => {
    el = await fixture(html`
      <sl-rich-text-editor
        .value=${'<h1>One</h1><h2>Two</h2><h4>Four</h4><h5>Five</h5><h6>Six</h6>'}></sl-rich-text-editor>
    `);

    expect(el.value).to.equal('<h2>One</h2><h2>Two</h2><h4>Four</h4><h4>Five</h4><h4>Six</h4>');

    setCaret(el, find(el, 'One'));
    await el.updateComplete;
    expect(select().value).to.equal('h2');
  });
});

describe('events', () => {
  let matchMedia: SinonStub | undefined;

  afterEach(() => matchMedia?.restore());

  it('should not let the toggle events of the toolbar leave the editor', async () => {
    const el = await fixture<RichTextEditor>(
        html`<sl-rich-text-editor .value=${'<p>Hello</p>'}></sl-rich-text-editor>`
      ),
      onToggle = spy();

    el.addEventListener('sl-toggle', onToggle);
    const button = await vi.waitFor(() => {
      const button = toolbarButton(el, 'bold').shadowRoot?.querySelector('button');

      expect(button).to.exist;

      return button!;
    });

    button.click();
    await el.updateComplete;

    expect(onToggle).not.to.have.been.called;
  });

  it('should not let the toggle events of the link sheet leave the editor', async () => {
    matchMedia = stubTouch();

    const el = await fixture<RichTextEditor>(
        html`<sl-rich-text-editor .value=${'<p>Hello</p>'}></sl-rich-text-editor>`
      ),
      sheet = el.renderRoot.querySelector<Dialog>('sl-dialog.link-sheet')!,
      onToggle = spy(),
      onSheetToggle = spy();

    el.addEventListener('sl-dialog-toggle', onToggle);
    sheet.addEventListener('sl-dialog-toggle', onSheetToggle);

    content(el).focus();
    await el.updateComplete;
    toolbarButton(el, 'link').click();
    await el.updateComplete;
    sheet.querySelector<HTMLElement>('.link-cancel')!.click();

    await vi.waitFor(() => expect(sheet.dialog?.open).to.be.false);
    await vi.waitFor(() => expect(onSheetToggle).to.have.been.called);
    expect(onToggle).not.to.have.been.called;
  });
});

describe('label', () => {
  let el: RichTextEditor;

  const clickLabel = async (template: TemplateResult): Promise<void> => {
    const field = await fixture<FormField>(html`
      <sl-form-field label="Description">${template}</sl-form-field>
    `);

    el = field.querySelector('sl-rich-text-editor')!;
    await vi.waitFor(() => expect(field.querySelector('label')).to.exist);
    await el.updateComplete;

    field.querySelector('label')!.click();
  };

  it('should focus the text when the label is clicked', async () => {
    await clickLabel(html`<sl-rich-text-editor></sl-rich-text-editor>`);

    expect(document.activeElement).to.equal(content(el));
  });

  it('should not focus the text when disabled', async () => {
    await clickLabel(html`<sl-rich-text-editor disabled></sl-rich-text-editor>`);

    expect(document.activeElement).not.to.equal(content(el));
  });

  it('should not focus the text when something in the editor is clicked', async () => {
    el = await fixture(html`
      <sl-rich-text-editor features="default character-count"></sl-rich-text-editor>
    `);
    el.renderRoot.querySelector<HTMLElement>('[part="footer"]')!.click();

    expect(document.activeElement).not.to.equal(content(el));
  });
});

describe('content without text', () => {
  const picture = defineFeature({
    name: 'picture',
    nodes: {
      picture: {
        attrs: { src: {} },
        group: 'inline',
        inline: true,
        parseDOM: [
          { tag: 'img[src]', getAttrs: (dom: HTMLElement) => ({ src: dom.getAttribute('src') }) }
        ],
        toDOM: node => ['img', { src: node.attrs.src as string }]
      }
    }
  });

  it('should not be empty with only an image', async () => {
    const value = '<p><img src="data:,"></p>',
      el = await fixture<RichTextEditor>(html`
        <sl-rich-text-editor
          .features=${['default', picture]}
          .value=${value}
          required></sl-rich-text-editor>
      `);

    expect(el.value).to.equal(value);
    expect(el.empty).to.be.false;
    expect(el.valid).to.be.true;
  });

  ['<p></p>', '<p> </p>', '<p><br></p>'].forEach(value => {
    it(`should be empty with ${value}`, async () => {
      const el = await fixture<RichTextEditor>(html`
        <sl-rich-text-editor .value=${value} required></sl-rich-text-editor>
      `);

      expect(el.value).to.equal('');
      expect(el.empty).to.be.true;
      expect(el.valid).to.be.false;
    });
  });
});

describe('links', () => {
  let el: RichTextEditor;

  [
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:x'
  ].forEach(href => {
    it(`should keep the text but not the address of ${JSON.stringify(href)}`, async () => {
      const link = document.createElement('a');

      link.setAttribute('href', href);
      link.textContent = 'this';

      el = await fixture(html`
        <sl-rich-text-editor
          .value=${`<p>Read ${link.outerHTML}</p>`}
          readonly></sl-rich-text-editor>
      `);

      expect(content(el).querySelector('a')).not.to.exist;
      expect(el.value).to.equal('<p>Read this</p>');
      expect(normalizeHref(href)).to.equal('');
    });
  });

  it('should not render an unsafe address that a feature or plugin adds', async () => {
    el = await fixture(html`
      <sl-rich-text-editor .value=${'<p>Hello</p>'}></sl-rich-text-editor>
    `);

    const { link } = el.view!.state.schema.marks;

    el.view!.dispatch(
      el.view!.state.tr.addMark(1, 6, link.create({ href: 'javascript:alert(1)' }))
    );

    expect(content(el).querySelector('a')).not.to.have.attribute('href');
    expect(el.value).not.to.contain('javascript');
  });

  it('should not find a link that ends before the text the caret is in', async () => {
    el = await fixture(html`
      <sl-rich-text-editor
        .value=${'<p><a href="https://a.nl">link</a> and more</p>'}></sl-rich-text-editor>
    `);

    const { link } = el.view!.state.schema.marks;

    setCaret(el, 5);
    expect(getLinkRange(el.view!.state, link).href).to.equal('https://a.nl');

    setCaret(el, 8);
    expect(getLinkRange(el.view!.state, link)).to.deep.equal({ from: 8, href: '', to: 8 });
  });

  it('should show the link popover inside the full-screen dialog', async () => {
    el = await fixture(html`
      <sl-rich-text-editor .value=${'<p>Hello</p>'} allow-fullscreen></sl-rich-text-editor>
    `);
    await el.enterFullscreen();

    expect(el.linkPopover?.closest('dialog.fullscreen')).to.exist;

    toolbarButton(el, 'link').click();
    await vi.waitFor(
      () => expect(el.linkPopover?.querySelector('input')?.matches(':focus')).to.be.true
    );
    await userEvent.keyboard('example.com{Enter}');
    expect(el.value).to.contain('<a href="https://example.com">');

    await el.exitFullscreen();
    expect(el.linkPopover).to.exist;
  });

  it('should keep the formatting when only the address changes on touch', async () => {
    const matchMedia = stubTouch();

    try {
      el = await fixture(html`
        <sl-rich-text-editor
          .value=${'<p>One <strong>two</strong></p><p>three</p>'}></sl-rich-text-editor>
      `);
      content(el).focus();
      el.view!.dispatch(
        el.view!.state.tr.setSelection(
          TextSelection.create(el.view!.state.doc, 1, el.view!.state.doc.content.size - 1)
        )
      );
      await el.updateComplete;
      toolbarButton(el, 'link').click();
      await el.updateComplete;

      el.renderRoot.querySelector<HTMLElement & { value: string }>('.link-url')!.value =
        'https://a.nl';
      el.renderRoot.querySelector<HTMLElement>('.link-apply')!.click();

      expect(el.view!.state.doc.childCount).to.equal(2);
      expect(content(el).querySelector('strong')).to.have.text('two');
      expect(content(el).querySelectorAll('a[href="https://a.nl"]').length).to.be.at.least(2);
    } finally {
      matchMedia.restore();
    }
  });
});

describe('quotes', () => {
  it('should keep a list when removing the quote around it', async () => {
    const el = await fixture<RichTextEditor>(html`
      <sl-rich-text-editor
        .value=${'<blockquote><ul><li><p>One</p></li><li><p>Two</p></li></ul></blockquote>'}></sl-rich-text-editor>
    `);

    setCaret(el, find(el, 'Two'));
    await el.updateComplete;
    toolbarButton(el, 'block-quote').click();

    expect(el.value).to.equal('<ul><li><p>One</p></li><li><p>Two</p></li></ul>');
  });
});

describe('parsing', () => {
  it('should not run event handlers in the value', async () => {
    const onError = spy();

    (window as unknown as { onEditorError(): void }).onEditorError = onError;

    await fixture(html`
      <sl-rich-text-editor
        .value=${'<p>Hello<img src="data:image/png;base64,x" onerror="onEditorError()"></p>'}></sl-rich-text-editor>
    `);
    await new Promise(resolve => setTimeout(resolve, 100));

    expect(onError).not.to.have.been.called;
  });
});

describe('features', () => {
  it('should only remove the status of the feature itself', async () => {
    const contexts: EditorFeatureContext[] = [],
      create = (name: string) =>
        defineFeature({
          name,
          plugins: context => {
            contexts.push(context);

            return [];
          }
        }),
      el = await fixture<RichTextEditor>(html`
        <sl-rich-text-editor
          .features=${['default', create('one'), create('two')]}></sl-rich-text-editor>
      `);

    contexts[0].setStatus('Failed');
    contexts[1].setStatus('');
    expect(el.status).to.equal('Failed');

    contexts[1].setStatus('Found');
    expect(el.status).to.equal('Found');

    contexts[1].setStatus('');
    expect(el.status).to.equal('Failed');

    contexts[0].setStatus('');
    expect(el.status).to.equal('');
  });

  it('should translate the toolbar buttons again after the language changes', async () => {
    let label = 'Star';

    const star = defineFeature({
        name: 'star',
        toolbarItems: () => [
          { id: 'star', group: 'blocks', icon: 'bold', isEnabled: () => true, label, toggle: true }
        ]
      }),
      el = await fixture<RichTextEditor>(html`
        <sl-rich-text-editor .features=${[star]}></sl-rich-text-editor>
      `),
      { view } = el;

    expect(toolbarButton(el, 'star')).to.have.attribute('tooltip', 'Star');

    label = 'Ster';
    window.dispatchEvent(
      new CustomEvent(LOCALE_STATUS_EVENT, { detail: { readyLocale: 'nl', status: 'ready' } })
    );
    await el.updateComplete;

    expect(toolbarButton(el, 'star')).to.have.attribute('tooltip', 'Ster');
    expect(el.view).to.equal(view);
  });
});

describe('read-only on touch', () => {
  let matchMedia: SinonStub;

  beforeEach(() => (matchMedia = stubTouch()));

  afterEach(() => matchMedia.restore());

  it('should not dock the toolbar or hide the footer when the text gets the focus', async () => {
    const el = await fixture<RichTextEditor>(html`
      <sl-rich-text-editor
        features="default character-count"
        readonly
        .value=${'<p>Hello</p>'}></sl-rich-text-editor>
    `);

    content(el).focus();
    await el.updateComplete;

    expect(el.docked).to.be.false;
    expect(el.renderRoot.querySelector('[part="footer"]')).to.exist;
  });

  it('should undock when the focused editor becomes read-only', async () => {
    const el = await fixture<RichTextEditor>(
      html`<sl-rich-text-editor .value=${'<p>Hello</p>'}></sl-rich-text-editor>`
    );

    content(el).focus();
    await el.updateComplete;
    expect(el.docked).to.be.true;

    el.readonly = true;
    await el.updateComplete;
    expect(el.docked).to.be.false;
  });
});
