import { configureLocalization, str } from '@lit/localize';
import { type Form as SlForm } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonSpy, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import './register.js';
import { type SearchField, type SlSearchEvent } from './search-field.js';
import meta, { AsyncSuggestions } from './search-field.stories.js';

const asyncSuggestionsArgs = { ...meta.args, ...AsyncSuggestions.args } as Parameters<
  NonNullable<typeof AsyncSuggestions.render>
>[0];

describe('sl-search-field', () => {
  let el: SearchField;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-search-field></sl-search-field>`);
    });

    it('should have a search icon', () => {
      expect(el.renderRoot.querySelector('sl-icon[name="search"]')).to.exist;
    });

    it('should not have a clear button', () => {
      expect(el.renderRoot.querySelector('sl-field-button')).to.not.exist;
    });

    it('should not be disabled', () => {
      expect(el).not.to.have.attribute('disabled');
      expect(el.disabled).not.to.be.true;
    });

    it('should be disabled when set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
      expect(el.disabled).to.be.true;
    });

    it('should not have an explicit shape', () => {
      expect(el).not.to.have.attribute('shape');
      expect(el.shape).to.be.undefined;
    });

    it('should have a pill shape when set', async () => {
      el.shape = 'pill';
      await el.updateComplete;

      expect(el).to.have.attribute('shape', 'pill');
    });
  });

  describe('with value', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-search-field value="Foo"></sl-search-field>`);
    });

    it('should have a clear button', () => {
      const button = el.renderRoot.querySelector('button');

      expect(button).to.exist;
      expect(button).to.contain('sl-icon[name="circle-xmark"]');
    });

    it('should have a focusable clear button', () => {
      const button = el.renderRoot.querySelector('button');

      expect(button).to.exist;
      expect(button).not.to.have.attribute('tabindex', '-1');
    });

    it('should move focus from input to clear button when pressing Tab', async () => {
      const button = el.renderRoot.querySelector<HTMLButtonElement>('button'),
        input = el.querySelector<HTMLInputElement>('input');

      input?.focus();
      await userEvent.tab();

      expect(el.shadowRoot?.activeElement).to.equal(button);
    });

    it('should not have a clear button when disabled', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el.renderRoot.querySelector('button')).to.not.exist;
    });

    it('should not have a clear button when readonly', async () => {
      el.readonly = true;
      await el.updateComplete;

      expect(el.renderRoot.querySelector('button')).to.not.exist;
    });

    it('should clear the input when the clear button is clicked', async () => {
      el.renderRoot.querySelector('button')?.click();
      await el.updateComplete;

      expect(el.value).to.equal('');
    });

    it('should receive focus on the clear button', () => {
      const button = el.renderRoot.querySelector<HTMLButtonElement>('button');

      button?.focus();

      expect(el.shadowRoot?.activeElement).to.equal(button);
    });

    it('should clear the input when the escape key is pressed', async () => {
      el.focus();
      await userEvent.keyboard('{Escape}');

      expect(el.value).to.equal('');
    });

    it('should focus the input when the clear button is clicked', () => {
      el.renderRoot.querySelector('button')?.click();

      expect(document.activeElement).to.equal(el.querySelector('input'));
    });

    it('should emit a clear event when the clear button is clicked', () => {
      const onClear = spy();

      el.addEventListener('sl-clear', onClear);
      el.renderRoot.querySelector('button')?.click();

      expect(onClear).to.be.calledOnce;
    });

    it('should emit a search event when the clear button is clicked', () => {
      const onSearch: (value: string) => void = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.renderRoot.querySelector('button')?.click();

      expect(onSearch).to.be.calledOnceWith('');
    });

    it('should emit a clear event when the escape key is pressed', async () => {
      const onClear = spy();

      el.addEventListener('sl-clear', onClear);
      el.focus();
      await userEvent.keyboard('{Escape}');

      expect(onClear).to.be.calledOnce;
    });

    it('should emit a search event when the escape key is pressed', async () => {
      const onSearch: (value: string) => void = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.focus();
      await userEvent.keyboard('{Escape}');

      expect(onSearch).to.be.calledOnceWith('');
    });

    it('should emit a search event with the value when enter is pressed', async () => {
      const onSearch: (value: string) => void = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.focus();
      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.be.calledOnce;
      expect(onSearch).to.be.calledWith('Foo');
    });

    it('should clear the input when Enter is pressed on the clear button', async () => {
      const button = el.renderRoot.querySelector<HTMLButtonElement>('button');

      button?.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.value).to.equal('');
      expect(document.activeElement).to.equal(el.querySelector('input'));
    });

    it('should not emit a search event with the old value when Enter is pressed on the clear button', async () => {
      const onSearch: (value: string) => void = spy(),
        button = el.renderRoot.querySelector<HTMLButtonElement>('button');

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));

      button?.focus();
      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('');
    });

    it('should focus the input when Escape is pressed on the clear button', async () => {
      const button = el.renderRoot.querySelector<HTMLButtonElement>('button');

      button?.focus();
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.value).to.equal('');
      expect(document.activeElement).to.equal(el.querySelector('input'));
    });

    it('should clear the input when Space is pressed on the clear button', async () => {
      const button = el.renderRoot.querySelector<HTMLButtonElement>('button');

      button?.focus();
      await userEvent.keyboard('{Space}');
      await el.updateComplete;

      expect(el.value).to.equal('');
      expect(document.activeElement).to.equal(el.querySelector('input'));
    });
  });

  describe('debounced search', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-search-field></sl-search-field>`);
    });

    it('should emit sl-search event 300ms after typing stops', async () => {
      const onSearch: (value: string) => void = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.focus();

      // Type a character
      await userEvent.type(el.input, 'a');
      await el.updateComplete;

      // Should not emit immediately

      expect(onSearch).not.to.have.been.called;

      // Wait for debounce (300ms + buffer)

      await new Promise(resolve => setTimeout(resolve, 400));

      // Should have emitted after debounce period

      expect(onSearch).to.have.been.calledOnce;
      expect(onSearch).to.have.been.calledWith('a');
    });

    it('should reset debounce timer when typing continues', async () => {
      const onSearch: (value: string) => void = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.focus();

      // Type first character
      await userEvent.type(el.input, 'h');
      await el.updateComplete;

      // Wait 200ms (less than debounce period)
      await new Promise(resolve => setTimeout(resolve, 200));

      // Type second character - should reset timer
      await userEvent.type(el.input, 'e');
      await el.updateComplete;

      // Wait another 200ms (still less than 300ms from second character)
      await new Promise(resolve => setTimeout(resolve, 200));

      // Should not have emitted yet

      expect(onSearch).not.to.have.been.called;

      // Wait for remaining debounce time + buffer

      await new Promise(resolve => setTimeout(resolve, 200));

      // Should have emitted with full text

      expect(onSearch).to.have.been.calledOnce;
      expect(onSearch).to.have.been.calledWith('he');
    });

    it('should emit multiple events for separate typing sessions', async () => {
      const onSearch: (value: string) => void = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.focus();

      // First typing session
      await userEvent.type(el.input, 'hello');
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 400));

      expect(onSearch).to.have.been.calledOnce;
      expect(onSearch).to.have.been.calledWith('hello');

      // Clear and start new typing session

      el.clear();
      await el.updateComplete;
      await userEvent.type(el.input, 'world');
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 400));

      expect(onSearch).to.have.been.calledThrice;
      expect(onSearch).to.have.been.calledWith('world');
    });

    it('should emit sl-clear event and search event for empty value after debounce', async () => {
      const onSearch: (value: string) => void = spy();
      const onClear = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.addEventListener('sl-clear', onClear);
      el.focus();

      // Type and then delete
      await userEvent.type(el.input, 'a');
      await el.updateComplete;
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      // Wait for debounce + buffer
      await new Promise(resolve => setTimeout(resolve, 400));

      // Should emit search with empty string for empty value, and should emit clear

      expect(onSearch).to.have.been.calledOnceWith('');
      expect(onClear).to.have.been.calledOnce;
    });

    it('should cancel debounced search when Enter is pressed', async () => {
      const onSearch: (value: string) => void = spy();

      el.addEventListener('sl-search', (event: SlSearchEvent) => onSearch(event.detail));
      el.focus();

      // Type some text
      await userEvent.type(el.input, 'test');
      await el.updateComplete;

      // Press Enter before debounce completes
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      // Should emit immediately from Enter press

      expect(onSearch).to.have.been.calledOnce;
      expect(onSearch).to.have.been.calledWith('test');

      // Wait for where debounce would have fired + buffer

      await new Promise(resolve => setTimeout(resolve, 400));

      // Should still only have been called once (debounce was cancelled)

      expect(onSearch).to.have.been.calledOnce;
    });
  });

  describe('bold font loading', () => {
    const list = () => el.querySelector('sl-listbox');

    it('shows the list only after the bold font has loaded', async () => {
      let resolveFont!: (faces: FontFace[]) => void;
      const checkStub = stub(document.fonts, 'check').returns(false),
        loadStub = stub(document.fonts, 'load').returns(
          new Promise<FontFace[]>(resolve => (resolveFont = resolve))
        );

      // The font starts loading on first render: hold its fallback timeout from the start,
      // so a slow runner cannot show the list before the test means to.
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        el = await fixture(
          html`<sl-search-field
            aria-label="Search"
            autocomplete="list"
            .suggestions=${['García']}></sl-search-field>`
        );

        await userEvent.type(el.input, 'Gar');
        await el.updateComplete;

        expect(loadStub).to.have.been.calledOnce;
        expect(list()?.hidden ?? true).to.be.true;

        resolveFont([]);
        vi.useRealTimers();

        await expect.poll(() => list()?.hidden).to.equal(false);
        expect(list()!.querySelectorAll('sl-option')).to.have.length(1);
      } finally {
        vi.useRealTimers();
        checkStub.restore();
        loadStub.restore();
      }
    });

    it('shows the list with a fallback font when the bold font takes too long', async () => {
      const checkStub = stub(document.fonts, 'check').returns(false),
        loadStub = stub(document.fonts, 'load').returns(new Promise<FontFace[]>(() => undefined));

      // The font starts loading on first render: hold its fallback timeout from the start,
      // so a slow runner cannot show the list before the test means to.
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        el = await fixture(
          html`<sl-search-field
            aria-label="Search"
            autocomplete="list"
            .suggestions=${['García']}></sl-search-field>`
        );

        await userEvent.type(el.input, 'Gar');
        await el.updateComplete;

        expect(list()?.hidden ?? true).to.be.true;

        await vi.advanceTimersByTimeAsync(300);
        await el.updateComplete;

        expect(list()?.hidden).to.be.false;
      } finally {
        vi.useRealTimers();
        checkStub.restore();
        loadStub.restore();
      }
    });
  });

  describe('suggestions', () => {
    const phrases = ['García', 'High West Institute', 'Elementary High School'];
    const list = () => el.querySelector('sl-listbox')!;
    const options = () => [...list().querySelectorAll('sl-option')];
    const suffix = () => el.renderRoot.querySelector('.inline-suffix')?.textContent;
    const searchSpy = () => {
      const listener = spy();
      el.addEventListener('sl-search', (event: SlSearchEvent) => {
        listener(event.detail);
      });
      return listener;
    };

    beforeEach(async () => {
      el = await fixture(
        html`<sl-search-field
          aria-label="Search"
          autocomplete="both"
          .suggestions=${phrases}></sl-search-field>`
      );
    });

    it('should keep the heading and content aligned across the suggestion states', async () => {
      const container = () => el.renderRoot.querySelector<HTMLSlotElement>('.suggestions')!,
        heading = () => el.querySelector<HTMLElement>('.sl-suggestions-heading')!,
        message = () => el.querySelector<HTMLElement>('[slot="suggestions"][role="status"]')!;

      expect(container().hidden).to.be.true;

      el.suggestions = ['García'];
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(container().hidden).to.be.false;
      expect(heading().textContent).to.equal('Suggested searches');
      expect(heading().getAttribute('aria-hidden')).to.equal('true');
      expect(heading().getBoundingClientRect().bottom).to.be.at.most(
        list().getBoundingClientRect().top
      );

      const optionText = options()[0].shadowRoot!.querySelector('[part="wrapper"]')!,
        optionPosition = optionText.getBoundingClientRect(),
        headingInset = getComputedStyle(heading()).paddingInlineStart,
        panelHeight = container().getBoundingClientRect().height;

      el.suggestions = [];

      for (const [loading, unavailable, text] of [
        [false, false, 'No suggested searches'],
        [true, false, 'Finding suggestions…'],
        [false, true, 'Suggestions unavailable']
      ] as const) {
        el.loading = loading;
        el.unavailable = unavailable;
        await el.updateComplete;

        const bounds = message().getBoundingClientRect(),
          style = getComputedStyle(message());

        expect(container().hidden).to.be.false;
        expect(list().hidden).to.be.true;
        expect(message().textContent).to.equal(text);
        expect(getComputedStyle(heading()).paddingInlineStart).to.equal(headingInset);
        expect(bounds.left + parseFloat(style.paddingLeft)).to.be.closeTo(optionPosition.left, 0.1);
        expect(bounds.top + parseFloat(style.paddingTop)).to.be.closeTo(optionPosition.top, 0.1);
        expect(container().getBoundingClientRect().height).to.be.closeTo(panelHeight, 0.1);
      }

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(container().hidden).to.be.true;
    });

    it('keeps the typed value separate from the proposed suffix', async () => {
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');
      await expect.poll(suffix).to.equal('cía');
      expect(el.input.selectionStart).to.equal(3);
      expect(el.input.selectionEnd).to.equal(3);
      expect(options()).to.have.length(1);
    });

    it('searches typed words on Enter and cancels the pending search', async () => {
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(onSearch).to.have.been.calledOnceWith('Gar');
      expect(el.input.value).to.equal('Gar');
      expect(list().hidden).to.be.true;

      await new Promise(resolve => setTimeout(resolve, 350));

      expect(onSearch).to.have.been.calledOnce;
    });

    it('does not offer or accept an overlong inline proposal with Right Arrow', async () => {
      el.maxLength = 3;
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      await userEvent.keyboard('{ArrowRight}');

      expect(suffix()).to.be.undefined;
      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');
      expect(options()).to.have.length(0);
    });

    it('does not accept an overlong inline proposal with End', async () => {
      el.maxLength = 3;
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      await userEvent.keyboard('{End}');

      expect(suffix()).to.be.undefined;
      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');
    });

    it('offers only list phrases that fit maxlength and accepts a phrase at the limit', async () => {
      el.maxLength = 6;
      el.suggestions = ['Garden', 'Garland'];
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(options().map(option => option.value as string)).to.deep.equal(['Garden']);

      const onSearch = searchSpy();
      await userEvent.click(options()[0]);

      expect(el.value).to.equal('Garden');
      expect(el.input.value).to.equal('Garden');
      expect(onSearch).to.have.been.calledOnceWith('Garden');
    });

    it('rechecks maxlength before accepting a previously displayed inline proposal', async () => {
      await userEvent.type(el.input, 'Gar');

      await expect.poll(suffix).to.equal('cía');

      el.maxLength = 3;
      el.input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          bubbles: true,
          composed: true,
          cancelable: true
        })
      );

      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');

      await el.updateComplete;

      expect(suffix()).to.be.undefined;
      expect(options()).to.have.length(0);
    });

    it('rechecks maxlength before accepting a previously displayed list option by pointer', async () => {
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      const option = options()[0],
        onSearch = searchSpy();
      el.maxLength = 3;
      option.click();

      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');
      expect(onSearch).not.to.have.been.called;

      await el.updateComplete;

      expect(options()).to.have.length(0);
    });

    it('rechecks maxlength before accepting a focused list option with Enter', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}');
      const onSearch = searchSpy();
      el.maxLength = 3;
      list().dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          composed: true,
          cancelable: true
        })
      );

      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');
      expect(onSearch).not.to.have.been.called;

      await el.updateComplete;

      expect(options()).to.have.length(0);
      expect(document.activeElement).to.equal(el.input);
    });

    it('refreshes and accepts inline proposals when maxlength is increased', async () => {
      el.maxLength = 3;
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(suffix()).to.be.undefined;
      expect(options()).to.have.length(0);

      el.maxLength = 6;
      await el.updateComplete;

      await expect.poll(suffix).to.equal('cía');

      await userEvent.keyboard('{End}');

      expect(el.value).to.equal('García');
      expect(el.input.value).to.equal('García');
    });

    it('uses UTF-16 length for suggestion limits just like the native input', async () => {
      el.maxLength = 4;
      el.suggestions = ['Gar😀'];
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(suffix()).to.be.undefined;
      expect(options()).to.have.length(0);
      expect(el.input.value).to.equal('Gar');
    });

    it('checks the actual inline value length after matching a decomposed accent', async () => {
      el.maxLength = 6;
      el.suggestions = ['Garci\u0301a'];
      await userEvent.type(el.input, 'Garci');

      await expect.poll(suffix).to.equal('a');

      await userEvent.keyboard('{End}');

      expect(el.value).to.equal('Garcia');
      expect(el.input.value).to.equal('Garcia');
      expect(el.input.value.length).to.equal(6);
    });

    it('accepts the inline completion with ArrowRight', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      expect(el.value).to.equal('García');

      const onSearch = searchSpy();
      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('García');
    });

    it('accepts the inline completion with End', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{End}');
      await el.updateComplete;

      expect(el.value).to.equal('García');

      const onSearch = searchSpy();
      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('García');
    });

    it('updates the list without proposing an inline completion after Backspace', async () => {
      el.suggestionThreshold = 2;
      el.suggestions = ['García', 'Gates'];
      await userEvent.type(el.input, 'Gar');
      await expect.poll(suffix).to.equal('cía');

      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(el.value).to.equal('Ga');
      expect(el.input.value).to.equal('Ga');
      expect(suffix()).to.be.undefined;
      expect(options()).to.have.length(2);

      el.suggestions = ['García', 'Gates', 'Garden'];
      await el.updateComplete;

      expect(suffix()).to.be.undefined;
      expect(options()).to.have.length(3);

      await userEvent.keyboard('r');

      await expect.poll(suffix).to.equal('cía');
      expect(options()).to.have.length(2);
    });

    it('dismisses the suffix with Delete while preserving typed words', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{Delete}');
      await el.updateComplete;

      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');
      expect(suffix()).to.be.undefined;
    });

    it('does not complete a contains match that is not a prefix', async () => {
      el.matching = 'contains';
      await userEvent.type(el.input, 'School');
      await el.updateComplete;

      expect(el.input.value).to.equal('School');
      expect(options()).to.have.length(1);
      expect(options()[0].querySelector('strong')?.textContent).to.equal('School');
    });

    it('filters by prefix and emphasises the remainder', async () => {
      await userEvent.type(el.input, 'High');
      await el.updateComplete;

      expect(options()).to.have.length(1);
      expect(options()[0].querySelector('strong')?.textContent).to.equal(' West Institute');
      expect(options()[0].querySelector('span')?.textContent).to.equal('High West Institute');
    });

    it('supports contains filtering independently of inline prefix completion', async () => {
      el.matching = 'contains';
      await userEvent.type(el.input, 'High');
      await el.updateComplete;

      expect(options()).to.have.length(2);
      expect(options()[0].querySelector('strong')?.textContent).to.equal('High');
      expect(options()[1].querySelector('strong')?.textContent).to.equal('High');
      expect(el.input.value).to.equal('High');
      await expect.poll(suffix).to.equal(' West Institute');
    });

    it('moves through Clear to the separately focusable list with Tab', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.tab();

      expect(el.renderRoot.querySelector('button')?.matches(':focus')).to.be.true;

      await userEvent.tab();

      expect(document.activeElement).to.equal(list());
      expect(list().getAttribute('aria-activedescendant')).to.equal(options()[0].id);
      expect(el.input.getAttribute('aria-controls')).to.equal(list().id);
    });

    it('searches the focused suggestion on Enter in the list', async () => {
      const onSearch = searchSpy();
      el.matching = 'contains';
      await userEvent.type(el.input, 'High');
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      await el.updateComplete;

      expect(onSearch).to.have.been.calledOnceWith('Elementary High School');
      expect(el.value).to.equal('Elementary High School');
      expect(document.activeElement).to.equal(el.input);
      expect(list().hidden).to.be.true;
    });

    it('clears immediately on Escape below the suggestion threshold', async () => {
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Ga');
      await el.updateComplete;

      expect(list().hidden).to.be.true;
      expect(suffix()).to.be.undefined;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.value).to.equal('');
      expect(el.input.value).to.equal('');
      expect(onSearch).to.have.been.calledOnceWith('');
    });

    it('clears immediately on Escape in inline mode when no completion matches', async () => {
      el.autocomplete = 'inline';
      await userEvent.type(el.input, 'School');
      await el.updateComplete;

      expect(suffix()).to.be.undefined;
      expect(list().hidden).to.be.true;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.value).to.equal('');
      expect(el.input.value).to.equal('');
    });

    it('dismisses a visible inline proposal before clearing on the next Escape', async () => {
      el.autocomplete = 'inline';
      await userEvent.type(el.input, 'Gar');

      await expect.poll(suffix).to.equal('cía');

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.value).to.equal('Gar');
      expect(suffix()).to.be.undefined;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.value).to.equal('');
    });

    it('dismisses a visible suggestion status before clearing on the next Escape', async () => {
      el.suggestions = [];
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      const message = el.querySelector<HTMLElement>('[slot="suggestions"][role="status"]')!;

      expect(message.hidden).to.be.false;
      expect(list().hidden).to.be.true;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.value).to.equal('Gar');
      expect(message.hidden).to.be.true;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.value).to.equal('');
    });

    it('aligns a default medium pill field with its suggestions without outer padding', async () => {
      el.shape = 'pill';
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      const field = el.renderRoot.querySelector<HTMLElement>('.field')!;

      expect(getComputedStyle(el).paddingInlineStart).to.equal('0px');
      expect(getComputedStyle(el).paddingInlineEnd).to.equal('0px');
      expect(field.getBoundingClientRect().left).to.equal(el.getBoundingClientRect().left);
      expect(field.getBoundingClientRect().right).to.equal(el.getBoundingClientRect().right);
      const suggestions = el.renderRoot.querySelector<HTMLElement>('.suggestions')!;

      expect(suggestions.getBoundingClientRect().left).to.equal(field.getBoundingClientRect().left);
      expect(suggestions.getBoundingClientRect().width).to.equal(
        field.getBoundingClientRect().width
      );
    });

    it('removes outer padding from an explicitly medium pill field', async () => {
      el.shape = 'pill';
      el.size = 'md';
      await el.updateComplete;

      expect(getComputedStyle(el).paddingInlineStart).to.equal('0px');
      expect(getComputedStyle(el).paddingInlineEnd).to.equal('0px');
    });

    it('keeps a large pill field free of outer padding', async () => {
      el.shape = 'pill';
      el.size = 'lg';
      await el.updateComplete;

      expect(getComputedStyle(el).paddingInlineStart).to.equal('0px');
      expect(getComputedStyle(el).paddingInlineEnd).to.equal('0px');
    });

    it('closes the list with Escape and returns focus without clearing', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}{Escape}');
      await el.updateComplete;

      expect(document.activeElement).to.equal(el.input);
      expect(el.value).to.equal('Gar');
      expect(list().hidden).to.be.true;

      await userEvent.keyboard('{Escape}');

      expect(el.value).to.equal('');
    });

    it('selects suggestions by pointer', async () => {
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Gar');
      await userEvent.click(options()[0]);

      expect(onSearch).to.have.been.calledOnceWith('García');
    });

    it('counts only non-space characters towards the configurable threshold', async () => {
      el.autocomplete = 'list';
      await userEvent.type(el.input, ' G ');
      await el.updateComplete;

      expect(list().hidden).to.be.true;

      el.suggestionThreshold = 1;
      await el.updateComplete;

      expect(list().hidden).to.be.false;
    });

    it('supports off mode', async () => {
      el.autocomplete = 'off';
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(list().hidden).to.equal(true);
      expect(el.input.value).to.equal('Gar');
      expect(suffix()).to.be.undefined;
      expect(el.input.autocomplete).to.equal('off');
      expect(el.input.getAttribute('aria-autocomplete')).to.equal('none');
    });

    it('supports inline mode', async () => {
      el.autocomplete = 'inline';
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(list().hidden).to.equal(true);
      expect(el.input.value).to.equal('Gar');
      await expect.poll(suffix).to.equal('cía');
      expect(el.input.autocomplete).to.equal('off');
      expect(el.input.getAttribute('aria-autocomplete')).to.equal('inline');
    });

    it('supports list mode', async () => {
      el.autocomplete = 'list';
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(list().hidden).to.equal(false);
      expect(el.input.value).to.equal('Gar');
      expect(suffix()).to.be.undefined;
      expect(el.input.autocomplete).to.equal('off');
      expect(el.input.getAttribute('aria-autocomplete')).to.equal('list');
    });

    it('keeps searching available in the loading state', async () => {
      el['loading'] = true;
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      const message = el.querySelector('[slot="suggestions"][role="status"]') as HTMLElement;

      expect(message.hidden).to.be.false;
      expect(message.textContent).to.equal('Finding suggestions…');
      expect(el.input.value).to.equal('Gar');

      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('Gar');
    });

    it('keeps searching available in the unavailable state', async () => {
      el['unavailable'] = true;
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      const message = el.querySelector('[slot="suggestions"][role="status"]') as HTMLElement;

      expect(message.hidden).to.be.false;
      expect(message.textContent).to.equal('Suggestions unavailable');
      expect(el.input.value).to.equal('Gar');

      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('Gar');
    });

    it('keeps searching available in the empty state', async () => {
      el.suggestions = [];
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      const message = el.querySelector('[slot="suggestions"][role="status"]') as HTMLElement;

      expect(message.hidden).to.be.false;
      expect(message.textContent).to.equal('No suggested searches');
      expect(el.input.value).to.equal('Gar');

      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('Gar');
    });

    it('updates suggestions when an asynchronous response arrives', async () => {
      el.loading = true;
      await userEvent.type(el.input, 'Gar');
      el.suggestions = ['Garcia Ruiz'];
      el.loading = false;
      await el.updateComplete;

      expect(options()).to.have.length(1);
      expect(el.value).to.equal('Gar');
      expect(el.input.value).to.equal('Gar');
      await expect.poll(suffix).to.equal('cia Ruiz');
    });

    it('accepts native options and observes changes to them', async () => {
      el.suggestions = undefined;
      const option = document.createElement('option');
      option.textContent = 'Garland';
      el.append(option);
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(el.input.value).to.equal('Gar');
      await expect.poll(suffix).to.equal('land');

      option.textContent = 'Garden';
      await new Promise(resolve => setTimeout(resolve, 0));
      await el.updateComplete;

      expect(el.input.value).to.equal('Gar');
      await expect.poll(suffix).to.equal('den');
    });

    it('matches accents and expanded letters while highlighting original text', async () => {
      el.autocomplete = 'list';
      el.suggestions = ['García', 'Straße'];
      await userEvent.type(el.input, 'Garcia');
      await el.updateComplete;

      expect(options()).to.have.length(1);
      expect(options()[0].value).to.equal('García');

      el.clear();
      await userEvent.type(el.input, 'Strasse');
      await el.updateComplete;

      expect(options()).to.have.length(1);
      expect(options()[0].value).to.equal('Straße');
    });

    it('should highlight the original spelling when oe matches ø', async () => {
      el.matching = 'contains';
      el.suggestions = ['Søren'];
      const onSearch = searchSpy();

      await userEvent.type(el.input, 'Soer');
      await expect.poll(suffix).to.equal('en');

      expect(options()).to.have.length(1);
      expect(options()[0].querySelector('strong')?.textContent).to.equal('Sør');

      await userEvent.keyboard('{ArrowDown}{Enter}');

      expect(onSearch).to.have.been.calledWith('Søren');
      expect(el.input.value).to.equal('Søren');
    });

    it('uses original display offsets for a decomposed accent in inline completion', async () => {
      el.suggestions = ['Garci\u0301a Ruiz'];
      await userEvent.type(el.input, 'Garci');
      await el.updateComplete;

      expect(el.input.value).to.equal('Garci');
      await expect.poll(suffix).to.equal('a Ruiz');
      expect(el.value).to.equal('Garci');
    });

    it('searches only typed words when the debounce expires', async () => {
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Gar');
      await new Promise(resolve => setTimeout(resolve, 350));

      expect(onSearch).to.have.been.calledOnceWith('Gar');
      expect(el.input.value).to.equal('Gar');
      await expect.poll(suffix).to.equal('cía');
    });

    it('closes on focus leaving the component', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();
      await el.updateComplete;

      expect(list().hidden).to.be.true;
      expect(el.input.value).to.equal('Gar');
    });

    it('keeps the field size unchanged when overlay suggestions open', async () => {
      const height = el.getBoundingClientRect().height;
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(el.getBoundingClientRect().height).to.equal(height);

      el.suggestionPlacement = 'flow';
      await el.updateComplete;

      expect(el.getBoundingClientRect().height).to.be.greaterThan(height);
    });

    it('serializes and validates only accepted text while the inline proposal is visible', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-search-field
            aria-label="Search"
            name="q"
            pattern="Gar"
            autocomplete="both"
            .suggestions=${phrases}></sl-search-field>
        </form>
      `);
      el = form.querySelector('sl-search-field')!;
      await userEvent.type(el.input, 'Gar');

      await expect.poll(suffix).to.equal('cía');
      expect(new FormData(form).get('q')).to.equal('Gar');
      expect(el.input.checkValidity()).to.be.true;
      expect(el.validity.patternMismatch).to.be.false;

      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      expect(new FormData(form).get('q')).to.equal('García');
      expect(el.input.checkValidity()).to.be.false;
      expect(el.validity.patternMismatch).to.be.true;
    });

    it('preserves native select-all deletion with Backspace', async () => {
      await userEvent.type(el.input, 'Gar');

      await expect.poll(suffix).to.equal('cía');

      el.input.select();
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(el.value).to.equal('');
      expect(el.input.value).to.equal('');
      expect(suffix()).to.be.undefined;
    });

    it('preserves native select-all deletion with Delete', async () => {
      await userEvent.type(el.input, 'Gar');

      await expect.poll(suffix).to.equal('cía');

      el.input.select();
      await userEvent.keyboard('{Delete}');
      await el.updateComplete;

      expect(el.value).to.equal('');
      expect(el.input.value).to.equal('');
      expect(suffix()).to.be.undefined;
    });

    it('preserves native deletion of a custom selected range', async () => {
      await userEvent.type(el.input, 'Gar');
      el.input.setSelectionRange(1, 3);
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(el.value).to.equal('G');
      expect(el.input.value).to.equal('G');
    });

    it('hides closed suggestions in flow mode without reserving space', async () => {
      el.suggestionPlacement = 'flow';
      await el.updateComplete;
      const height = el.getBoundingClientRect().height;

      expect(getComputedStyle(list()).display).to.equal('none');
      expect(list().getBoundingClientRect().height).to.equal(0);

      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;

      expect(getComputedStyle(list()).display).not.to.equal('none');
      expect(el.getBoundingClientRect().height).to.be.greaterThan(height);

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(getComputedStyle(list()).display).to.equal('none');
      expect(el.getBoundingClientRect().height).to.equal(height);
    });

    it('keeps focused suggestions unselected until the query matches a phrase', async () => {
      el.autocomplete = 'list';
      el.suggestions = ['García', 'Garden', 'Garland'];
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await list().updateComplete;
      await Promise.all(options().map(option => option.updateComplete));
      const active = options()[1],
        icon = active.renderRoot.querySelector('sl-icon')!;

      expect(el.value).to.equal('Gar');
      expect(list().getAttribute('aria-activedescendant')).to.equal(active.id);
      expect(active.hasAttribute('current')).to.be.true;
      expect(
        options().map(option => option.getAttribute('aria-selected') === 'true')
      ).to.deep.equal([false, false, false]);
      expect(options().map(option => option.getAttribute('aria-selected'))).to.deep.equal([
        'false',
        'false',
        'false'
      ]);
      expect(getComputedStyle(icon).visibility).to.equal('hidden');
      expect(getComputedStyle(list()).outlineStyle).to.equal('none');
      expect(getComputedStyle(active).outlineStyle).to.equal('solid');
      expect(parseFloat(getComputedStyle(active).outlineWidth)).to.be.greaterThan(0);
    });

    it('keeps the focus outline of the first and last option inside the scrolling list', async () => {
      el.autocomplete = 'list';
      el.suggestions = ['García', 'Garden', 'Garland'];
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}');
      await Promise.all(options().map(option => option.updateComplete));

      const outline = (option: HTMLElement) =>
          parseFloat(getComputedStyle(option).outlineOffset) +
          parseFloat(getComputedStyle(option).outlineWidth),
        first = options()[0],
        last = options()[2];

      expect(first.getBoundingClientRect().top - outline(first)).to.be.at.least(
        list().getBoundingClientRect().top
      );

      await userEvent.keyboard('{End}');
      await last.updateComplete;

      expect(last.getBoundingClientRect().bottom + outline(last)).to.be.at.most(
        list().getBoundingClientRect().bottom
      );
    });

    it('keeps the exact query selected while focus moves to another suggestion', async () => {
      el.autocomplete = 'list';
      el.suggestions = ['Garden', 'Gardener', 'Gardenia'];
      await userEvent.type(el.input, 'Garden');
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await list().updateComplete;
      await Promise.all(options().map(option => option.updateComplete));

      expect(el.value).to.equal('Garden');
      expect(list().getAttribute('aria-activedescendant')).to.equal(options()[1].id);
      expect(options()[0].hasAttribute('selected')).to.be.false;
      expect(getComputedStyle(options()[0].renderRoot.querySelector('sl-icon')!).display).to.equal(
        'none'
      );
      expect(
        options().map(option => option.getAttribute('aria-selected') === 'true')
      ).to.deep.equal([true, false, false]);
      expect(options().map(option => option.getAttribute('aria-selected'))).to.deep.equal([
        'true',
        'false',
        'false'
      ]);
    });

    it('selects a matching phrase only after its inline proposal is accepted', async () => {
      el.suggestions = ['García', 'García Ruiz'];
      await userEvent.type(el.input, 'Gar');
      await expect.poll(suffix).to.equal('cía');

      expect(el.value).to.equal('Gar');
      expect(
        options().map(option => option.getAttribute('aria-selected') === 'true')
      ).to.deep.equal([false, false]);

      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;
      await list().updateComplete;
      await Promise.all(options().map(option => option.updateComplete));

      expect(el.value).to.equal('García');
      expect(
        options().map(option => option.getAttribute('aria-selected') === 'true')
      ).to.deep.equal([true, false]);
      expect(options().map(option => option.getAttribute('aria-selected'))).to.deep.equal([
        'true',
        'false'
      ]);
    });

    it('clears option selection when editing the query back to a partial phrase', async () => {
      el.autocomplete = 'list';
      el.suggestions = ['Garden', 'Gardener'];
      await userEvent.type(el.input, 'Garden');
      await el.updateComplete;

      expect(
        options().map(option => option.getAttribute('aria-selected') === 'true')
      ).to.deep.equal([true, false]);

      el.clear();
      await userEvent.type(el.input, 'Gar');
      await el.updateComplete;
      await list().updateComplete;

      expect(
        options().map(option => option.getAttribute('aria-selected') === 'true')
      ).to.deep.equal([false, false]);
      expect(options().map(option => option.getAttribute('aria-selected'))).to.deep.equal([
        'false',
        'false'
      ]);
    });

    it('keeps an active suggestion through updates while the list has focus', async () => {
      const onSearch = searchSpy();
      el.suggestions = ['Garden', 'García'];
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      el.suggestions = ['Garland', 'Garden', 'García'];
      await el.updateComplete;

      expect(document.activeElement).to.equal(list());
      expect(list().getAttribute('aria-activedescendant')).to.equal(options()[2].id);

      await list().updateComplete;
      await Promise.all(options().map(option => option.updateComplete));
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(options().map(option => option.getAttribute('aria-selected'))).to.deep.equal([
        'false',
        'false',
        'false'
      ]);
      expect(
        options().map(option => option.getAttribute('aria-selected') === 'true')
      ).to.deep.equal([false, false, false]);

      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('García');
    });

    it('activates the first remaining suggestion if the active phrase is removed', async () => {
      const onSearch = searchSpy();
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}');
      el.suggestions = ['Garden'];
      await el.updateComplete;

      expect(list().getAttribute('aria-activedescendant')).to.equal(options()[0].id);

      await userEvent.keyboard('{Enter}');

      expect(onSearch).to.have.been.calledOnceWith('Garden');
    });

    it('returns focus to the field if an update empties the focused list', async () => {
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}');
      el.suggestions = [];
      await el.updateComplete;

      expect(document.activeElement).to.equal(el.input);
      expect(list().hidden).to.be.true;
    });

    it('matches Greek final sigma consistently in uppercase and lowercase queries', async () => {
      el.suggestions = ['ΟΔΟΣ'];
      await userEvent.type(el.input, 'ΟΔΟΣ');
      await el.updateComplete;

      expect(options()).to.have.length(1);

      el.clear();
      await userEvent.type(el.input, 'οδος');
      await el.updateComplete;

      expect(options()).to.have.length(1);
    });

    it('does not complete a partial folded-character expansion', async () => {
      el.suggestions = ['Straße'];
      await userEvent.type(el.input, 'Stras');
      await el.updateComplete;

      expect(options()).to.have.length(1);
      expect(suffix()).to.be.undefined;

      await userEvent.keyboard('{ArrowRight}');

      expect(el.value).to.equal('Stras');

      await userEvent.keyboard('s');

      await expect.poll(suffix).to.equal('e');

      await userEvent.keyboard('{ArrowRight}');

      expect(el.value).to.equal('Strasse');
    });

    it('keeps the loaded async story suggestions available during keyboard navigation', async () => {
      el = await fixture(AsyncSuggestions.render!(asyncSuggestionsArgs, {} as never));
      await userEvent.type(el.input, 'Gar');

      await expect.poll(() => el.loading).toBe(false);

      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      expect(el.loading).to.be.false;
      expect(document.activeElement).to.equal(list());
      expect(getComputedStyle(list()).display).not.to.equal('none');

      await userEvent.keyboard('{Enter}');

      expect(el.value).to.equal('García');
    });

    it('reloads async suggestions when the same query is pasted after clearing', async () => {
      el = await fixture(AsyncSuggestions.render!(asyncSuggestionsArgs, {} as never));
      const input = page.getByRole('searchbox').and(page.getByPlaceholder('Try Gar'));

      await input.fill('Gar');
      expect(el.loading).to.be.true;

      await userEvent.click(el.renderRoot.querySelector('button')!);
      expect(el.loading).to.be.false;
      expect(el.suggestions).to.deep.equal([]);

      await input.fill('Gar');
      expect(el.loading).to.be.true;

      await expect.poll(() => el.loading).toBe(false);
      expect(el.suggestions).to.deep.equal(['García', 'Garden', 'Garland']);
      expect(options()).to.have.length(3);
    });

    it('refreshes suggestion labels and status after a locale-only update', async () => {
      const { setLocale } = configureLocalization({
        sourceLocale: 'en',
        targetLocales: ['pl'],
        // Keep the component test independent of generated locale modules and their build.
        loadLocale: () =>
          Promise.resolve({
            templates: {
              'sl.searchField.suggestions': 'Sugerowane wyszukiwania',
              'sl.searchField.loading': 'Wyszukiwanie sugestii…',
              'sl.searchField.inlineCompletion': str`Sugerowane uzupełnienie: ${0}. Naciśnij strzałkę w prawo lub End, aby zaakceptować.`
            }
          })
      });
      el.loading = true;
      await userEvent.type(el.input, 'Gar');
      const message = el.querySelector('[slot="suggestions"][role="status"]')!;

      expect(message.textContent).to.equal('Finding suggestions…');

      try {
        await setLocale('pl');
        await el.updateComplete;

        expect(list().getAttribute('aria-label')).to.equal('Sugerowane wyszukiwania');
        expect(message.textContent).to.equal('Wyszukiwanie sugestii…');

        el.loading = false;
        await el.updateComplete;
        await userEvent.keyboard('{ArrowDown}');
        const activeId = list().getAttribute('aria-activedescendant');
        await setLocale('en');
        await el.updateComplete;

        expect(list().getAttribute('aria-label')).to.equal('Suggested searches');
        expect(list().getAttribute('aria-activedescendant')).to.equal(activeId);

        await userEvent.keyboard('{Escape}');
        el.autocomplete = 'inline';
        el.input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));

        await expect.poll(suffix).to.equal('cía');

        await setLocale('pl');
        await el.updateComplete;

        expect(el.querySelector('[slot="inline-description"]')?.textContent).to.equal(
          'Sugerowane uzupełnienie: García. Naciśnij strzałkę w prawo lub End, aby zaakceptować.'
        );
      } finally {
        await setLocale('en');
      }
    });

    it('preserves native form submission on Enter in off mode', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-search-field
            name="q"
            aria-label="Search"
            .autocomplete=${'off'}
            .suggestions=${phrases}></sl-search-field>
        </form>
      `);
      const onSubmit = spy();
      form.addEventListener('submit', event => {
        event.preventDefault();
        onSubmit(new FormData(form).get('q'));
      });
      el = form.querySelector('sl-search-field')!;
      await userEvent.type(el.input, 'Gar');
      const onSearch = searchSpy();
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).to.have.been.calledOnceWith('Gar');
      expect(onSearch).to.have.been.calledOnceWith('Gar');
    });

    it('preserves sl-form submission on Enter in off mode', async () => {
      const form = await fixture<SlForm>(html`
        <sl-form>
          <sl-search-field
            name="q"
            aria-label="Search"
            .autocomplete=${'off'}
            .suggestions=${phrases}></sl-search-field>
        </sl-form>
      `);
      const onSubmit = spy();
      form.addEventListener('sl-submit', onSubmit);
      el = form.querySelector('sl-search-field')!;
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
    });

    it('preserves native form submission on Enter in both mode', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-search-field
            name="q"
            aria-label="Search"
            .autocomplete=${'both'}
            .suggestions=${phrases}></sl-search-field>
        </form>
      `);
      const onSubmit = spy();
      form.addEventListener('submit', event => {
        event.preventDefault();
        onSubmit(new FormData(form).get('q'));
      });
      el = form.querySelector('sl-search-field')!;
      await userEvent.type(el.input, 'Gar');
      const onSearch = searchSpy();
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).to.have.been.calledOnceWith('Gar');
      expect(onSearch).to.have.been.calledOnceWith('Gar');
    });

    it('should submit a native form once using its submit button', async () => {
      const onSubmit = spy((event: SubmitEvent) => event.preventDefault());
      const form = await fixture<HTMLFormElement>(html`
        <form @submit=${onSubmit}>
          <sl-search-field aria-label="Search"></sl-search-field>
          <input aria-label="Other" />
          <button>Search</button>
        </form>
      `);
      el = form.querySelector('sl-search-field')!;
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
      expect(onSubmit.firstCall.args[0].submitter).to.equal(form.querySelector('button'));
    });

    it('preserves sl-form submission on Enter in both mode', async () => {
      const form = await fixture<SlForm>(html`
        <sl-form>
          <sl-search-field
            name="q"
            aria-label="Search"
            .autocomplete=${'both'}
            .suggestions=${phrases}></sl-search-field>
        </sl-form>
      `);
      const onSubmit = spy();
      form.addEventListener('sl-submit', onSubmit);
      el = form.querySelector('sl-search-field')!;
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
    });

    it('does not submit a form when Enter chooses a list suggestion', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-search-field
            name="q"
            aria-label="Search"
            autocomplete="both"
            .suggestions=${phrases}></sl-search-field>
        </form>
      `);
      const submit = spy(form, 'requestSubmit');
      el = form.querySelector('sl-search-field')!;
      await userEvent.type(el.input, 'Gar');
      await userEvent.keyboard('{ArrowDown}{Enter}');

      expect(el.value).to.equal('García');
      expect(submit).not.to.have.been.called;
    });

    it('does not submit a form while composing text', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><sl-search-field aria-label="Search"></sl-search-field></form>
      `);
      el = form.querySelector('sl-search-field')!;
      const submit = spy(form, 'requestSubmit');
      el.input.dispatchEvent(
        new CompositionEvent('compositionstart', { bubbles: true, composed: true })
      );
      el.input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          composed: true
        })
      );

      expect(submit).not.to.have.been.called;
    });

    it('announces an inline-only proposal and describes it without replacing other descriptions', async () => {
      const ariaNotify = spy(document, 'ariaNotify');
      el.autocomplete = 'inline';
      const hint = document.createElement('p');
      hint.id = 'search-hint';
      hint.textContent = 'Search by surname';
      el.append(hint);
      el.input.setAttribute('aria-describedby', hint.id);
      await userEvent.type(el.input, 'Gar');

      await expect.poll(suffix).to.equal('cía');

      const description = el.querySelector<HTMLElement>('[slot="inline-description"]')!;

      await vi.waitFor(() => expect(ariaNotify).to.have.been.calledOnce);

      expect(ariaNotify.firstCall.args).to.deep.equal([
        'Suggested completion: García. Press Right Arrow or End to accept.'
      ]);
      expect(description.hidden).to.be.true;
      expect(description.textContent).to.equal(
        'Suggested completion: García. Press Right Arrow or End to accept.'
      );
      expect(el.input.getAttribute('aria-describedby')?.split(' ')).to.deep.equal([
        hint.id,
        description.id
      ]);
      expect(el.input.value).to.equal('Gar');
      expect(list().hidden).to.be.true;

      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      expect(el.value).to.equal('García');
      expect(description.textContent).to.equal('');
      expect(el.input.getAttribute('aria-describedby')).to.equal(hint.id);
      expect(ariaNotify).to.have.been.calledOnce;

      ariaNotify.restore();
    });

    describe('while the announcement is delayed by ariaNotify()', () => {
      let ariaNotify: SinonSpy<Parameters<Document['ariaNotify']>>;

      const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 300));

      beforeEach(async () => {
        ariaNotify = spy(document, 'ariaNotify');
        el.autocomplete = 'inline';
        await el.updateComplete;

        el.input.focus();
        el.input.value = 'Gar';
        el.input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        await vi.waitUntil(() => suffix() === 'cía', { interval: 5 });
      });

      afterEach(() => ariaNotify.restore());

      it('should announce the proposal when nothing changes', async () => {
        await wait();

        expect(ariaNotify).to.have.been.calledOnce;
      });

      it('should not announce the proposal when it is dismissed', async () => {
        el.input.value = 'Garx';
        el.input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        await wait();

        expect(suffix()).not.to.equal('cía');
        expect(ariaNotify).not.to.have.been.called;
      });

      it('should not announce the proposal when the search field is removed', async () => {
        el.remove();
        await wait();

        expect(ariaNotify).not.to.have.been.called;
      });
    });

    it('ignores Enter during composition', () => {
      const onSearch = searchSpy();
      el.input.dispatchEvent(
        new CompositionEvent('compositionstart', { bubbles: true, composed: true })
      );
      el.input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          composed: true
        })
      );

      expect(onSearch).not.to.have.been.called;
    });

    it('closes suggestions when disabled or readonly', async () => {
      await userEvent.type(el.input, 'Gar');
      el.readonly = true;
      await el.updateComplete;

      expect(list().hidden).to.be.true;
      expect(el.input.value).to.equal('Gar');
    });
  });
});
