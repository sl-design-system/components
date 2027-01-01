import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FallbackSelect } from './fallback-select.js';

customElements.define('sl-fallback-select', FallbackSelect);

/** Wait for the mutation observers and the update of the select. */
const settled = async (el: FallbackSelect): Promise<void> => {
  await new Promise(resolve => setTimeout(resolve));
  await el.updateComplete;
};

describe('FallbackSelect', () => {
  let el: FallbackSelect<string>;

  const mirrors = (): HTMLElement[] => Array.from(el.querySelectorAll('sl-option'));

  describe('native options', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-fallback-select aria-label="Select an option">
          <option value="1">Option 1</option>
          <option value="2" disabled>Option 2</option>
          <option value="3">Option 3</option>
        </sl-fallback-select>
      `);
      await settled(el);
    });

    it('should have an <sl-option> for every <option>', () => {
      expect(mirrors().map(o => o.textContent)).to.deep.equal(['Option 1', 'Option 2', 'Option 3']);
      expect(el.options.map(o => o.value)).to.deep.equal(['1', '2', '3']);
      expect(el.options.map(o => !!o.disabled)).to.deep.equal([false, true, false]);
    });

    it('should hide the native options', () => {
      const [option] = el.querySelectorAll('option');

      expect(option.offsetHeight).to.equal(0);
    });

    it('should select the option that has the value', async () => {
      el.value = '3';
      await settled(el);

      expect(el.button).to.have.trimmed.text('Option 3');
    });

    it('should emit an sl-change event when the user selects an option', async () => {
      const onChange = spy((event: SlChangeEvent<string>) => event.detail);

      el.addEventListener('sl-change', onChange);

      await userEvent.click(el.button);
      await userEvent.click(mirrors()[2]);

      expect(onChange).to.have.been.calledOnce;
      expect(onChange).to.have.returned('3');
      expect(el.value).to.equal('3');
    });

    it('should support adding and removing options', async () => {
      const option = document.createElement('option'),
        [first] = mirrors();

      option.textContent = 'Option 4';
      el.append(option);
      await settled(el);

      expect(mirrors().map(o => o.textContent)).to.deep.equal([
        'Option 1',
        'Option 2',
        'Option 3',
        'Option 4'
      ]);
      expect(mirrors()[0]).to.equal(first);

      el.querySelector('option')!.remove();
      await settled(el);

      expect(el.options.map(o => o.value)).to.deep.equal(['2', '3', 'Option 4']);
    });

    it('should update the button when the selected option changes', async () => {
      el.value = '3';
      await settled(el);

      el.querySelector('option:last-of-type')!.textContent = 'Renamed';
      await settled(el);
      await settled(el);

      expect(el.button).to.have.trimmed.text('Renamed');
      expect(el.value).to.equal('3');
    });

    it('should update the value when the value of the selected option changes', async () => {
      el.value = '3';
      await settled(el);

      el.querySelector('option:last-of-type')!.setAttribute('value', '33');
      await settled(el);
      await settled(el);

      expect(el.value).to.equal('33');
    });
  });

  it('should support groups, separators and a selected option', async () => {
    el = await fixture(html`
      <sl-fallback-select aria-label="Select an option">
        <optgroup label="Group 1">
          <option>A</option>
          <option selected>B</option>
        </optgroup>
        <hr />
        <option>C</option>
      </sl-fallback-select>
    `);
    await settled(el);

    expect(el.value).to.equal('B');
    expect(el.querySelector('sl-option-group')).to.have.property('label', 'Group 1');
    expect(el.querySelector(':scope > hr[data-mirror]')).to.exist;
  });

  it('should not preselect the option again after the user has cleared it', async () => {
    el = await fixture(html`
      <sl-fallback-select aria-label="Select an option" clearable>
        <option>A</option>
        <option selected>B</option>
      </sl-fallback-select>
    `);
    await settled(el);

    el.button.focus();
    await userEvent.keyboard('{Backspace}');
    el.append(document.createElement('option'));
    await settled(el);

    expect(el.value).to.be.undefined;
  });

  it('should leave <sl-option> elements alone', async () => {
    el = await fixture(html`
      <sl-fallback-select aria-label="Select an option" value="2">
        <sl-option value="1">Option 1</sl-option>
        <sl-option value="2">Option 2</sl-option>
      </sl-fallback-select>
    `);
    await settled(el);

    expect(mirrors()).to.have.length(2);
    expect(el.querySelector('[data-mirror]')).not.to.exist;
  });
});
