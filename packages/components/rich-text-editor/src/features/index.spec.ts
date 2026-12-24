import { afterEach, describe, expect, it } from 'vitest';
import '../register.js';
import { type RichTextEditor } from '../rich-text-editor.js';

const value =
  '<ul data-type="task-list"><li data-checked="true" data-task="a"><p>Read chapter 4.2</p></li></ul>';

// This has its own file, since a feature is only loaded once.
describe('loading the checklist feature', () => {
  const create = (props: Partial<RichTextEditor>): RichTextEditor => {
    const el = document.createElement('sl-rich-text-editor');

    Object.assign(el, props);
    document.body.append(el);

    return el;
  };

  afterEach(() => document.querySelectorAll('sl-rich-text-editor').forEach(el => el.remove()));

  it('should wait for the feature without losing the value', async () => {
    const el = create({ features: 'default checklist', required: true, value }),
      existing = create({ value: '<p>Hello</p>' }),
      changed = create({ features: 'default checklist' }),
      moved = create({ features: 'default checklist', value });

    // The first render, while the feature is still loading
    await new Promise<void>(resolve => queueMicrotask(resolve));
    await existing.updateComplete;

    expect(el.view).to.be.undefined;
    expect(el.value).to.equal(value);
    expect(el.validity.valueMissing).to.be.false;
    expect(el.renderRoot.querySelectorAll('[data-toolbar-item]')).to.have.length.above(5);
    expect(existing.view).to.exist;

    el.focus();
    existing.features = 'default checklist';
    changed.features = 'bold';
    moved.remove();

    await Promise.resolve();
    existing.value = value;

    await Promise.all([el, existing, changed].map(editor => editor.updateComplete));

    expect(el.value).to.equal(value);
    expect(el.querySelector('sl-checkbox')?.checked).to.be.true;
    expect(el.matches(':focus-within')).to.be.true;

    expect(existing.value).to.equal(value);
    expect(existing.querySelector('sl-checkbox')).to.exist;

    expect(changed.hasFeature('checklist')).to.be.false;
    expect(changed.renderRoot.querySelectorAll('[data-toolbar-item]')).to.have.lengthOf(1);

    // Removed while loading, and back afterwards
    expect(moved.view).to.be.undefined;
    document.body.append(moved);
    await moved.updateComplete;
    expect(moved.value).to.equal(value);
    expect(moved.querySelector('sl-checkbox')).to.exist;
  });
});
