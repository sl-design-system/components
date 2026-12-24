import { faHighlighter } from '@fortawesome/pro-regular-svg-icons';
import { faHighlighter as fasHighlighter } from '@fortawesome/pro-solid-svg-icons';
import { type IconDefinition } from '@sl-design-system/icon';
import { type ToggleButton } from '@sl-design-system/toggle-button';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { toggleMark } from 'prosemirror-commands';
import { AllSelection } from 'prosemirror-state';
import { spy, stub } from 'sinon';
import { describe, expect, it } from 'vitest';
import { createMarkItem, defineFeature } from '../index.js';
import '../register.js';
import { RichTextEditor } from '../rich-text-editor.js';
import { mentions } from './mentions.js';

/** A feature as an app would make it. */
const createHighlight = (name: string) =>
  defineFeature({
    name,
    defaults: { color: 'yellow' },
    icons: [faHighlighter, fasHighlighter] as IconDefinition[],
    marks: {
      highlight: { parseDOM: [{ tag: 'mark' }], toDOM: () => ['mark', 0] }
    },
    keymap: ({ schema }) => ({ 'Mod-Shift-h': toggleMark(schema.marks.highlight) }),
    toolbarItems: ({ options, schema }) => [
      createMarkItem({
        id: name,
        icon: 'highlighter',
        label: `Highlight ${options.color}`,
        type: schema.marks.highlight
      })
    ]
  });

const value = '<p>Read <mark>chapter 4.2</mark></p>',
  plain = '<p>Read chapter 4.2</p>';

const button = (el: RichTextEditor): HTMLElement | null | undefined =>
  el.renderRoot.querySelector('sl-icon[name="far-highlighter"]')?.closest('sl-toggle-button');

// A feature can't be unregistered, so each test uses its own name.
describe('RichTextEditor.register()', () => {
  it('should make a feature known by its name, without turning it on', async () => {
    RichTextEditor.register(createHighlight('highlight-a'));

    const without = await fixture<RichTextEditor>(
        html`<sl-rich-text-editor .value=${value}></sl-rich-text-editor>`
      ),
      el = await fixture<RichTextEditor>(html`
        <sl-rich-text-editor features="default highlight-a" .value=${value}></sl-rich-text-editor>
      `);

    expect(without.value).to.equal(plain);
    expect(without.hasFeature('highlight-a')).to.be.false;
    expect(button(without)).not.to.exist;

    expect(el.value).to.equal(value);
    expect(el.hasFeature('highlight-a')).to.be.true;

    el.view!.dispatch(el.view!.state.tr.setSelection(new AllSelection(el.view!.state.doc)));
    await el.updateComplete;
    button(el)!.click();
    expect(el.value).to.equal(plain);

    button(el)!.click();
    expect(el.value).to.equal('<p><mark>Read chapter 4.2</mark></p>');
  });

  it('should register several features, including mentions', async () => {
    RichTextEditor.register(
      createHighlight('highlight-b'),
      mentions.configure({ source: () => [] })
    );

    const el = await fixture<RichTextEditor>(html`
      <sl-rich-text-editor features="highlight-b mentions"></sl-rich-text-editor>
    `);

    expect(el.hasFeature('highlight-b')).to.be.true;
    expect(el.hasFeature('mentions')).to.be.true;
  });

  it('should throw when the name is in use or invalid', () => {
    RichTextEditor.register(createHighlight('highlight-c'));

    ['highlight-c', 'bold', 'default'].forEach(name =>
      expect(() => RichTextEditor.register(createHighlight(name))).to.throw('already')
    );
    ['-highlight', 'My feature', ''].forEach(name =>
      expect(() => RichTextEditor.register(createHighlight(name))).to.throw('kebab-case')
    );
  });

  describe('after the editor is on the page', () => {
    const create = async (name: string): Promise<RichTextEditor> => {
      const warn = stub(console, 'warn');

      try {
        const el = await fixture<RichTextEditor>(html`
          <sl-rich-text-editor features="default ${name}" .value=${value}></sl-rich-text-editor>
        `);

        expect(warn).to.have.been.calledOnce;
        expect(el.value).to.equal(plain);

        return el;
      } finally {
        warn.restore();
      }
    };

    it('should add the feature with all of the original value', async () => {
      const el = await create('highlight-d'),
        onChange = spy();

      el.addEventListener('sl-change', onChange);
      RichTextEditor.register(createHighlight('highlight-d'));
      await el.updateComplete;

      expect(el.value).to.equal(value);
      expect(button(el)).to.exist;
      expect(onChange).not.to.have.been.called;
    });

    it('should keep what the user has typed in the meantime', async () => {
      const el = await create('highlight-e');

      el.view!.dispatch(el.view!.state.tr.insertText('Please r', 1, 2));
      RichTextEditor.register(createHighlight('highlight-e'));
      await el.updateComplete;

      expect(el.value).to.equal('<p>Please read chapter 4.2</p>');
      expect(el.hasFeature('highlight-e')).to.be.true;
    });

    it('should add the feature to an editor that was not in the DOM', async () => {
      const el = await create('highlight-f'),
        parent = el.parentElement!;

      el.remove();
      RichTextEditor.register(createHighlight('highlight-f'));
      parent.append(el);
      await el.updateComplete;

      expect(el.value).to.equal(value);
    });

    it('should leave editors alone that do not name the feature', async () => {
      const el = await fixture<RichTextEditor>(
          html`<sl-rich-text-editor features="default"></sl-rich-text-editor>`
        ),
        { view } = el;

      RichTextEditor.register(createHighlight('highlight-g'));
      await el.updateComplete;

      expect(el.view).to.equal(view);
    });
  });
});

describe('features property', () => {
  const highlight = createHighlight('highlight-local');

  it('should take a feature that only this editor uses', async () => {
    const el = await fixture<RichTextEditor>(html`
      <sl-rich-text-editor
        .features=${['default', '-strike', highlight.configure({ color: 'green' })]}
        .value=${value}></sl-rich-text-editor>
    `);

    expect(el.value).to.equal(value);
    expect(el.hasFeature('strike')).to.be.false;

    await (button(el) as ToggleButton).updateComplete;
    expect(button(el)?.shadowRoot?.querySelector('button')).to.have.attribute(
      'aria-label',
      'Highlight green'
    );
  });

  it('should keep the editor when the new array has the same features', async () => {
    const el = await fixture<RichTextEditor>(html`
        <sl-rich-text-editor .features=${['default', highlight]}></sl-rich-text-editor>
      `),
      { view } = el;

    el.features = ['default', highlight];
    await el.updateComplete;
    expect(el.view).to.equal(view);

    el.features = ['default'];
    await el.updateComplete;
    expect(el.view).not.to.equal(view);
    expect(el.hasFeature('highlight-local')).to.be.false;
  });

  it('should keep the other options when configuring a feature', () => {
    const feature = defineFeature({ name: 'test', defaults: { a: 1, b: 2 } });

    expect(feature.configure({ b: 3 }).defaults).to.deep.equal({ a: 1, b: 3 });
    expect(feature.configure({ b: 3 }).configure({ a: 4 }).defaults).to.deep.equal({ a: 4, b: 3 });
    expect(feature.defaults).to.deep.equal({ a: 1, b: 2 });
  });

  it('should throw when two features define the same mark', async () => {
    const { buildSchema } = await import('../schema.js');

    expect(() => buildSchema(new Set(), [highlight, createHighlight('other')])).to.throw(
      '"other" and "highlight-local" both define "highlight"'
    );
  });
});
