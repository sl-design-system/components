import { Checkbox } from '@sl-design-system/checkbox';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { TextSelection } from 'prosemirror-state';
import { type SinonStub, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../register.js';
import { type RichTextEditor } from '../rich-text-editor.js';
import { type ChecklistProgress, type ChecklistTicks, checklist } from './checklist.js';

const value =
  '<ul data-type="task-list"><li data-checked="true" data-task="a"><p>Read chapter 4.2</p></li><li data-checked="false" data-task="b"><p>Answer questions 1–5</p></li></ul>';

const toolbarLabels = (el: RichTextEditor): string[] =>
  Array.from(el.renderRoot.querySelectorAll('[data-toolbar-item]')).map(
    item =>
      item.getAttribute('aria-label') ??
      item.shadowRoot?.querySelector('button')?.getAttribute('aria-label') ??
      ''
  );

const content = (el: RichTextEditor): HTMLElement =>
  el.querySelector<HTMLElement>('.sl-rich-text-editor-content')!;

const boxes = (el: RichTextEditor): Checkbox[] =>
  Array.from(content(el).querySelectorAll('sl-checkbox'));

const checked = (el: RichTextEditor): boolean[] => boxes(el).map(box => !!box.checked);

/** A promise that the test settles. */
const defer = () => {
  let resolve!: () => void, reject!: (error: Error) => void;

  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, reject, resolve };
};

let el: RichTextEditor;

describe('checklist', () => {
  beforeEach(async () => {
    el = await fixture(html`
      <sl-rich-text-editor
        .features=${['default', checklist]}
        .value=${'<ul data-type="task-list"><li data-task="a" data-checked="true"><p>Read chapter 4.2</p></li><li data-task="b" data-checked="false"><p>Answer questions 1–5</p></li></ul>'}></sl-rich-text-editor>
    `);
  });

  it('should render an sl-checkbox per item', () => {
    const boxes = content(el).querySelectorAll('sl-checkbox');

    expect(boxes).to.have.length(2);
    expect(boxes[0].checked).to.be.true;
    expect(boxes[1].checked).to.be.false;
  });

  it('should define the checkbox in its own registry only', () => {
    expect(customElements.get('sl-checkbox')).to.be.undefined;
    expect(content(el).querySelector('sl-checkbox')).to.be.an.instanceof(Checkbox);
  });

  it('should name each checkbox by its item text', async () => {
    const input = content(el).querySelector('sl-checkbox input')!;

    // The checkbox forwards its name to the inner input after it has rendered
    await new Promise(resolve => requestAnimationFrame(resolve));

    expect(input).to.have.attribute('aria-label', 'Read chapter 4.2');
  });

  it('should not include nested items in the checkbox name', async () => {
    el.value =
      '<ul data-type="task-list"><li data-task="a" data-checked="false"><p>Answer questions 1–5</p><ul data-type="task-list"><li data-task="b" data-checked="false"><p>Draw the Calvin cycle</p></li></ul></li></ul>';
    await el.updateComplete;
    await new Promise(resolve => requestAnimationFrame(resolve));

    const inputs = content(el).querySelectorAll('sl-checkbox input');

    expect(inputs[0]).to.have.attribute('aria-label', 'Answer questions 1–5');
    expect(inputs[1]).to.have.attribute('aria-label', 'Draw the Calvin cycle');
  });

  it('should name the checkbox of an empty item', async () => {
    el.value = '<ul data-type="task-list"><li data-task="a" data-checked="false"><p></p></li></ul>';
    await el.updateComplete;
    await new Promise(resolve => requestAnimationFrame(resolve));

    expect(content(el).querySelector('sl-checkbox input')).to.have.attribute(
      'aria-label',
      'Checklist item'
    );
  });

  it('should keep the checkboxes out of the Tab order while editing', async () => {
    await new Promise(resolve => requestAnimationFrame(resolve));

    const inputs = Array.from(content(el).querySelectorAll<HTMLInputElement>('sl-checkbox input'));

    expect(inputs).to.have.length(2);
    expect(inputs.every(input => input.tabIndex === -1)).to.be.true;
  });

  it('should have the list role, which is not part of the value', () => {
    expect(content(el).querySelector('ul')).to.have.attribute('role', 'list');
    expect(el.value).to.equal(value);
  });

  it('should announce that an item is ticked when the caret moves to it', () => {
    const onAnnounce = spy(),
      view = el.view!,
      setCaret = (pos: number): void =>
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, pos)));

    // The first item is ticked, the second is not.
    const second = view.state.doc.firstChild!.firstChild!.nodeSize + 3;

    el.focus();
    setCaret(second);
    document.body.addEventListener('sl-announce', onAnnounce);

    try {
      setCaret(3);
      expect(onAnnounce).to.have.been.calledOnce;
      expect(
        (onAnnounce.firstCall.args[0] as CustomEvent<{ message: string }>).detail.message
      ).to.equal('Checked');

      setCaret(4);
      setCaret(second);
      expect(onAnnounce).to.have.been.calledOnce;
    } finally {
      document.body.removeEventListener('sl-announce', onAnnounce);
    }
  });

  it('should announce the new state when ticking with Ctrl/⌘+Enter', async () => {
    const onAnnounce = spy(),
      mac = /Mac/.test(navigator.platform),
      view = el.view!;

    document.body.addEventListener('sl-announce', onAnnounce);

    try {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 3)));
      content(el).dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          ctrlKey: !mac,
          key: 'Enter',
          metaKey: mac
        })
      );
      await el.updateComplete;

      expect(el.value).to.contain('<li data-checked="false" data-task="a">');
      expect(onAnnounce).to.have.been.calledOnce;
      expect(
        (onAnnounce.firstCall.args[0] as CustomEvent<{ message: string }>).detail.message
      ).to.equal('Read chapter 4.2, not checked');
    } finally {
      document.body.removeEventListener('sl-announce', onAnnounce);
    }
  });

  it('should not let the checkbox events leave the editor', async () => {
    const onChange = spy();

    el.addEventListener('sl-change', onChange);
    content(el).querySelectorAll('sl-checkbox')[1].click();
    await el.updateComplete;

    expect(onChange).not.to.have.been.called;
    expect(el.value).to.contain('<li data-checked="true" data-task="b">');
  });

  it('should keep the checkbox out of the editable text', () => {
    const label = content(el).querySelector('.task-box');

    expect(label).to.have.attribute('contenteditable', 'false');
  });

  it('should toggle an item and keep its id', async () => {
    content(el).querySelectorAll('sl-checkbox')[1].click();
    await el.updateComplete;

    expect(el.value).to.contain('<li data-checked="true" data-task="b">');
  });

  it('should make the toggle undoable', async () => {
    content(el).querySelectorAll('sl-checkbox')[1].click();
    await el.updateComplete;

    const undo = el.renderRoot.querySelector('sl-button')!;
    expect(undo).not.to.have.attribute('disabled');
  });

  it('should give items without an id a new one', async () => {
    el.value =
      '<ul data-type="task-list"><li data-task="" data-checked="false"><p>New</p></li></ul>';
    await el.updateComplete;

    expect(el.value).to.match(/data-task="[^"]+"/);
  });

  it('should have a checklist button', () => {
    expect(toolbarLabels(el)).to.include('Checklist');
  });

  it('should disable the checkboxes when read-only', async () => {
    el.readonly = true;
    await el.updateComplete;

    const boxes = content(el).querySelectorAll('sl-checkbox');

    expect(Array.from(boxes).every(box => box.disabled)).to.be.true;
  });

  it('should keep the value when the feature is turned on later', async () => {
    el = await fixture(html`<sl-rich-text-editor></sl-rich-text-editor>`);
    el.features = ['default', checklist];
    await el.updateComplete;
    el.value = value;
    await el.updateComplete;

    expect(el.value).to.equal(value);
    expect(checked(el)).to.deep.equal([true, false]);
  });
});

describe('checklist progress', () => {
  let load: SinonStub, save: SinonStub, error: SinonStub;

  const create = async (props: Partial<RichTextEditor> = {}): Promise<RichTextEditor> => {
    const progress = { load, save } as unknown as ChecklistProgress;

    el = await fixture(html`
      <sl-rich-text-editor
        .features=${['default', checklist.configure({ progress })]}
        .value=${props.value ?? value}
        ?disabled=${props.disabled}
        ?readonly=${props.readonly ?? true}></sl-rich-text-editor>
    `);
    await new Promise(resolve => setTimeout(resolve));

    return el;
  };

  const settle = () => new Promise(resolve => setTimeout(resolve));

  beforeEach(() => {
    load = stub().resolves({ b: true } satisfies ChecklistTicks);
    save = stub().resolves();
    error = stub(console, 'error');
  });

  afterEach(() => error.restore());

  it('should show the ticks of the reader on top of those of the author', async () => {
    await create();

    expect(load).to.have.been.calledOnce;
    expect((load.firstCall.args[0] as { editor: RichTextEditor }).editor).to.equal(el);
    expect(checked(el)).to.deep.equal([true, true]);
    expect(boxes(el).some(box => box.disabled)).to.be.false;
    expect(el.value).to.equal(value);
  });

  it('should save a tick without changing the value', async () => {
    const onChange = spy();

    await create();
    el.addEventListener('sl-change', onChange);
    boxes(el)[0].click();

    expect(save).to.have.been.calledOnceWithExactly({
      checked: false,
      editor: el,
      id: 'a',
      text: 'Read chapter 4.2'
    });

    await settle();

    expect(checked(el)).to.deep.equal([false, true]);
    expect(content(el).querySelector('li')).to.have.attribute('data-checked', 'false');
    expect(el.value).to.equal(value);
    expect(onChange).not.to.have.been.called;
  });

  it('should tick items with the keyboard', async () => {
    await create();
    await new Promise(resolve => requestAnimationFrame(resolve));

    const input = content(el).querySelector<HTMLInputElement>('sl-checkbox input')!;

    expect(input.tabIndex).to.equal(0);

    input.focus();
    await userEvent.keyboard(' ');
    await settle();

    expect(save).to.have.been.calledOnce;
    expect(checked(el)).to.deep.equal([false, true]);
    expect(input.matches(':focus')).to.be.true;

    // The checkbox has its own focus ring
    const slot = el.renderRoot.querySelector('slot[name="content"]')!;
    expect(getComputedStyle(slot).outlineColor).to.equal('rgba(0, 0, 0, 0)');
  });

  it('should not let readers tick anything without ticks', async () => {
    load.resolves(undefined);
    await create();

    expect(checked(el)).to.deep.equal([true, false]);
    expect(boxes(el).every(box => box.disabled)).to.be.true;
  });

  it('should let a new reader start without ticks of their own', async () => {
    load.resolves({});
    await create();

    expect(checked(el)).to.deep.equal([true, false]);
    expect(boxes(el).some(box => box.disabled)).to.be.false;
  });

  it('should not tick items without an id', async () => {
    await create({
      value: '<ul data-type="task-list"><li data-task="" data-checked="false"><p>New</p></li></ul>'
    });

    expect(boxes(el)[0].disabled).to.be.true;
    expect(el.value).to.contain('data-task=""');
  });

  it('should not be used while editing or disabled', async () => {
    await create({ readonly: false });
    boxes(el)[1].click();
    await settle();

    expect(el.value).to.contain('<li data-checked="true" data-task="b">');

    await create({ disabled: true });

    expect(boxes(el).every(box => box.disabled)).to.be.true;
    expect(load).not.to.have.been.called;
    expect(save).not.to.have.been.called;
  });

  it('should load the ticks when the editor becomes read-only', async () => {
    await create({ readonly: false });

    el.readonly = true;
    await el.updateComplete;
    await settle();

    expect(load).to.have.been.calledOnce;
    expect(checked(el)).to.deep.equal([true, true]);

    el.readonly = false;
    await el.updateComplete;

    expect(checked(el)).to.deep.equal([true, false]);
  });

  it('should load the ticks again for another value', async () => {
    const first = defer();

    load.onFirstCall().returns(first.promise.then(() => ({ a: false })));
    load.onSecondCall().resolves({ c: true });
    await create();

    el.value =
      '<ul data-type="task-list"><li data-checked="false" data-task="c"><p>Other</p></li></ul>';
    await settle();
    first.resolve();
    await settle();

    expect(load).to.have.been.calledTwice;
    expect((load.firstCall.args[0] as { signal: AbortSignal }).signal.aborted).to.be.true;
    expect(checked(el)).to.deep.equal([true]);
  });

  it('should go back and tell the reader when saving fails', async () => {
    const onAnnounce = spy();

    document.body.addEventListener('sl-announce', onAnnounce);

    try {
      save.rejects(new Error('Offline'));
      await create();
      boxes(el)[0].click();
      await vi.waitFor(() => expect(onAnnounce).to.have.been.calledOnce);
      await el.updateComplete;

      expect(checked(el)).to.deep.equal([true, true]);
      expect(el.renderRoot.querySelector('.status')).to.have.text("Can't save your change");

      save.resolves();
      boxes(el)[0].click();
      await settle();
      await el.updateComplete;

      expect(checked(el)).to.deep.equal([false, true]);
      expect(el.renderRoot.querySelector('.status')).not.to.exist;
    } finally {
      document.body.removeEventListener('sl-announce', onAnnounce);
    }
  });

  it('should go back to the last saved state when ticks overlap', async () => {
    const first = defer(),
      second = defer();

    save.onFirstCall().returns(first.promise);
    save.onSecondCall().returns(second.promise);
    await create();

    boxes(el)[0].click();
    await el.updateComplete;
    boxes(el)[0].click();
    expect(checked(el)).to.deep.equal([true, true]);

    // The second one is what the reader wants, but only the first one is saved.
    second.reject(new Error('Offline'));
    await settle();
    expect(checked(el)).to.deep.equal([true, true]);

    first.resolve();
    await settle();
    expect(checked(el)).to.deep.equal([false, true]);
  });

  it('should tell the reader when loading fails', async () => {
    load.rejects(new Error('Offline'));
    await create();
    await el.updateComplete;

    expect(boxes(el).every(box => box.disabled)).to.be.true;
    expect(el.renderRoot.querySelector('.status')).to.have.text("Can't load your progress");
  });
});
