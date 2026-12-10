import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type EmojiBrowser } from './emoji-browser.js';
import { toSupportedLocale } from './emoji-service.js';
import './register.js';

const emojis = [
    {
      annotation: 'grinning face',
      group: 0,
      hexcode: '1F600',
      label: 'grinning face',
      order: 1,
      tags: ['smile'],
      unicode: '😀'
    },
    {
      annotation: 'red apple',
      group: 4,
      hexcode: '1F34E',
      label: 'red apple',
      order: 2,
      tags: ['fruit'],
      unicode: '🍎'
    }
  ],
  messages = {
    groups: [
      { key: 'smileys-emotion', message: 'smileys & emotion', order: 0 },
      { key: 'food-drink', message: 'food & drink', order: 4 }
    ],
    subgroups: []
  };

describe('toSupportedLocale', () => {
  it('should return a supported locale as is', () => {
    expect(toSupportedLocale('nl')).to.equal('nl');
    expect(toSupportedLocale('en-GB')).to.equal('en-gb');
  });

  it('should fall back to the language of an unsupported regional locale', () => {
    expect(toSupportedLocale('nl-NL')).to.equal('nl');
    expect(toSupportedLocale('de-AT')).to.equal('de');
  });

  it('should fall back to English for an unsupported or missing locale', () => {
    expect(toSupportedLocale('xx')).to.equal('en');
    expect(toSupportedLocale('default')).to.equal('en');
    expect(toSupportedLocale(undefined)).to.equal('en');
  });
});

describe('sl-emoji-browser', () => {
  let el: EmojiBrowser | undefined, fetch: MockInstance<typeof window.fetch>;

  beforeEach(() => {
    fetch = vi.spyOn(window, 'fetch').mockImplementation(input => {
      const url = input instanceof Request ? input.url : input.toString(),
        body = url.endsWith('/compact.json') ? emojis : messages;

      return Promise.resolve(new Response(JSON.stringify(body)));
    });
  });

  afterEach(() => {
    // Disconnect first, so resetting the document language doesn't load emojis without the stub
    el?.remove();
    fetch.mockRestore();
    document.documentElement.removeAttribute('lang');
  });

  it('should load the emojis for the language of the document without a locale', async () => {
    document.documentElement.lang = 'nl-NL';

    el = await fixture(html`<sl-emoji-browser base-url="/emoji"></sl-emoji-browser>`);
    await vi.waitFor(() => expect(el?.emojis?.size).to.equal(2));

    expect(fetch).toHaveBeenCalledWith('/emoji/nl/compact.json');
    expect(fetch).toHaveBeenCalledWith('/emoji/nl/messages.json');
  });

  it('should load the emojis for the locale when set', async () => {
    el = await fixture(
      html`<sl-emoji-browser base-url="/emoji" locale="de-AT"></sl-emoji-browser>`
    );
    await vi.waitFor(() => expect(el?.emojis?.size).to.equal(2));

    expect(fetch).toHaveBeenCalledWith('/emoji/de/compact.json');
  });

  it('should show frequently used emojis without a locale', async () => {
    el = await fixture(
      html`<sl-emoji-browser base-url="/emoji" frequently-used="🍎"></sl-emoji-browser>`
    );
    await vi.waitFor(() =>
      expect(el?.frequentlyUsedEmojis.map(e => e.unicode)).to.deep.equal(['🍎'])
    );
  });

  it('should search without a locale', async () => {
    el = await fixture(html`<sl-emoji-browser base-url="/emoji" query="smile"></sl-emoji-browser>`);
    await vi.waitFor(() => expect(el?.filteredEmojis.map(e => e.unicode)).to.deep.equal(['😀']));
  });

  it('should ignore emojis of a previous locale that load after the current one', async () => {
    let resolveEnglish: (response: Response) => void = () => {},
      slowRequest = true;

    // English has two groups and French one, so the test can tell them apart. Only the first
    // English request is slow, so the stale load can finish after the French one.
    fetch.mockImplementation(input => {
      const url = input instanceof Request ? input.url : input.toString(),
        english = url.startsWith('/emoji/en/'),
        body = url.endsWith('/compact.json')
          ? emojis
          : { ...messages, groups: english ? messages.groups : messages.groups.slice(0, 1) };

      if (english && slowRequest) {
        slowRequest = false;
        return new Promise(resolve => (resolveEnglish = resolve));
      }

      return Promise.resolve(new Response(JSON.stringify(body)));
    });

    el = await fixture(html`<sl-emoji-browser base-url="/emoji" locale="en"></sl-emoji-browser>`);

    el.locale = 'fr';
    await vi.waitFor(() => expect(el?.emojis?.size).to.equal(1));

    resolveEnglish(new Response(JSON.stringify(emojis)));
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith('/emoji/en/messages.json'));
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(el.emojis?.size).to.equal(1);
  });

  it('should reload the emojis when the locale changes', async () => {
    el = await fixture(html`<sl-emoji-browser base-url="/emoji" locale="en"></sl-emoji-browser>`);
    await vi.waitFor(() => expect(el?.emojis?.size).to.equal(2));

    el.locale = 'fr';
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith('/emoji/fr/messages.json'));
  });
});
