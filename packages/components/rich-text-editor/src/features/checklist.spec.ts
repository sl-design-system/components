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

// `ariaNotify()` in the shared package passes messages on after a delay
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 200));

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

const enter = (el: RichTextEditor): void => {
  content(el).dispatchEvent(
    new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })
  );
};

const task = (id: string, text: string, checked = false): string =>
  `<li data-checked="${checked}" data-task="${id}"><p>${text}</p></li>`;

const tasks = (...items: string[]): string => `<ul data-type="task-list">${items.join('')}</ul>`;

const checklistItems = (
  el: RichTextEditor
): Array<{ checked: boolean; id: string; text: string }> => {
  const items: Array<{ checked: boolean; id: string; text: string }> = [];

  el.view!.state.doc.descendants(node => {
    if (node.type.name === 'taskItem') {
      items.push({
        checked: node.attrs.checked as boolean,
        id: node.attrs.id as string,
        text: node.textContent
      });
    }
  });

  return items;
};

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

  it('should announce that an item is ticked when the caret moves to it', async () => {
    const ariaNotify = spy(document, 'ariaNotify'),
      view = el.view!,
      setCaret = (pos: number): void =>
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, pos)));

    // The first item is ticked, the second is not.
    const second = view.state.doc.firstChild!.firstChild!.nodeSize + 3;

    el.focus();
    setCaret(second);

    try {
      setCaret(3);
      await waitForAnnouncement();
      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify.firstCall.args[0]).to.equal('Checked');

      setCaret(4);
      setCaret(second);
      await waitForAnnouncement();
      expect(ariaNotify).to.have.been.calledOnce;
    } finally {
      ariaNotify.restore();
    }
  });

  it('should announce the new state when ticking with Ctrl/⌘+Enter', async () => {
    const ariaNotify = spy(document, 'ariaNotify'),
      mac = /Mac/.test(navigator.platform),
      view = el.view!;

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
      await waitForAnnouncement();
      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify.firstCall.args[0]).to.equal('Read chapter 4.2, not checked');
    } finally {
      ariaNotify.restore();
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

  [false, true].forEach(readonly => {
    it(`should keep items without an id${readonly ? ' when read-only' : ''}`, async () => {
      el = await fixture(html`
        <sl-rich-text-editor
          .features=${['default', checklist]}
          .value=${'<ul data-type="task-list"><li data-checked="true"><p>One</p></li><li><p>Two</p></li></ul>'}
          ?readonly=${readonly}></sl-rich-text-editor>
      `);

      expect(checklistItems(el).map(({ checked, text }) => ({ checked, text }))).to.deep.equal([
        { checked: true, text: 'One' },
        { checked: false, text: 'Two' }
      ]);
      expect(content(el).querySelector('ol')).not.to.exist;
      expect(checked(el)).to.deep.equal([true, false]);
    });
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
    const ariaNotify = spy(document, 'ariaNotify');

    try {
      save.rejects(new Error('Offline'));
      await create();
      boxes(el)[0].click();
      await vi.waitFor(() => expect(ariaNotify).to.have.been.calledOnce);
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
      ariaNotify.restore();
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

describe('identity of checklist items', () => {
  const create = (value: string): Promise<RichTextEditor> =>
    fixture(html`
      <sl-rich-text-editor
        .features=${['default', checklist]}
        .value=${value}></sl-rich-text-editor>
    `);

  it('should keep the id of an item when a copy is pasted before it', async () => {
    const el = await create(tasks(task('a', 'One'), task('b', 'Two', true))),
      { state } = el.view!,
      copy = state.doc.firstChild!.child(1);

    el.view!.dispatch(state.tr.insert(1, copy));

    const items = checklistItems(el);

    expect(items.map(({ text }) => text)).to.deep.equal(['Two', 'One', 'Two']);
    expect(items[0].id).not.to.equal('b');
    expect(items[1].id).to.equal('a');
    expect(items[2].id).to.equal('b');
  });

  it('should keep the tick and id with the text when splitting at the start', async () => {
    const el = await create(tasks(task('a', 'Read', true)));

    setCaret(el, find(el, 'Read'));
    enter(el);

    const items = checklistItems(el);

    expect(items.map(({ checked, text }) => ({ checked, text }))).to.deep.equal([
      { checked: false, text: '' },
      { checked: true, text: 'Read' }
    ]);
    expect(items[1].id).to.equal('a');
    expect(items[0].id).to.be.a('string').and.not.equal('a');
  });

  it('should add an item without a tick when splitting in the middle', async () => {
    const el = await create(tasks(task('a', 'ReadWrite', true)));

    setCaret(el, find(el, 'Write'));
    enter(el);

    const items = checklistItems(el);

    expect(items.map(({ checked, text }) => ({ checked, text }))).to.deep.equal([
      { checked: true, text: 'Read' },
      { checked: false, text: 'Write' }
    ]);
    expect(items[0].id).to.equal('a');
    expect(items[1].id).to.be.a('string').and.not.equal('a');
  });

  it('should keep generated ids when the editor starts over', async () => {
    const el = await create(tasks(task('', 'One'), task('x', 'Two'), task('x', 'Three'))),
      ids = checklistItems(el).map(({ id }) => id);

    expect(new Set(ids).size).to.equal(3);

    el.features = ['default', checklist, 'code'];
    await el.updateComplete;
    expect(checklistItems(el).map(({ id }) => id)).to.deep.equal(ids);

    const parent = el.parentElement!;
    el.remove();
    parent.append(el);
    await el.updateComplete;
    expect(checklistItems(el).map(({ id }) => id)).to.deep.equal(ids);
  });

  it('should have the generated ids in the value after becoming editable', async () => {
    const el = await fixture<RichTextEditor>(html`
        <sl-rich-text-editor
          .features=${['default', checklist]}
          .value=${tasks(task('', 'One'))}
          readonly></sl-rich-text-editor>
      `),
      onChange = spy();

    expect(checklistItems(el)[0].id).to.be.null;

    el.addEventListener('sl-change', onChange);
    el.readonly = false;
    await el.updateComplete;

    const { id } = checklistItems(el)[0];

    expect(id).to.be.a('string');
    expect(el.value).to.contain(`data-task="${id}"`);
    expect(el.dirty).to.be.false;

    el.focus();
    content(el).blur();
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(onChange).not.to.have.been.called;
  });

  it('should keep an item without text in the value', async () => {
    const value = tasks(task('a', '', true)),
      el = await create(value);

    expect(el.value).to.equal(value);

    el.required = true;
    await el.updateComplete;
    expect(el.valid).to.be.false;
  });
});
