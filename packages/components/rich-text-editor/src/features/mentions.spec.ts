import { type Avatar } from '@sl-design-system/avatar';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { undo } from 'prosemirror-history';
import { TextSelection } from 'prosemirror-state';
import { type SinonSpy, type SinonStub, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../register.js';
import { type RichTextEditor } from '../rich-text-editor.js';
import { type MentionSource, type MentionUser, mentions, mentionsKey } from './mentions.js';

const people: MentionUser[] = [
  { id: 'u_1', name: 'Sanne de Vries', description: 'Teacher' },
  { id: 'u_2', name: 'Samir Haddad' },
  { id: 'u_3', name: 'Noor Jansen' },
  { id: 'u_4', name: 'Sam' },
  { id: 'u_5', name: 'Sam Bakker' }
];

const search: MentionSource = query =>
  people.filter(({ name }) => ` ${name}`.toLowerCase().includes(` ${query.toLowerCase()}`));

const badge = '<span class="sl-mention" data-mention="u_3">@Noor Jansen</span>';

describe('mentions', () => {
  let el: RichTextEditor, source: SinonSpy;

  const content = (): HTMLElement => el.querySelector<HTMLElement>('.sl-rich-text-editor-content')!,
    list = (): HTMLElement => el.querySelector<HTMLElement>('.sl-rich-text-editor-mentions')!,
    isOpen = (): boolean => list().matches(':popover-open'),
    // The button moves its label to the native button
    mentionButton = (): HTMLElement | null | undefined =>
      el.renderRoot.querySelector('sl-icon[name="far-at"]')?.closest('sl-button'),
    names = (): string[] =>
      Array.from(list().querySelectorAll('.sl-mention-person > :first-child')).map(
        name => name.textContent
      ),
    selected = (): string | undefined =>
      list().querySelector('[aria-selected="true"] .sl-mention-person > :first-child')
        ?.textContent ?? undefined;

  const type = async (text: string): Promise<void> => {
    for (const char of text) {
      const view = el.view!,
        { from, to } = view.state.selection,
        deflt = () => view.state.tr.insertText(char, from, to);

      // The same path as ProseMirror takes for typed text
      if (!view.someProp('handleTextInput', fn => fn(view, from, to, char, deflt))) {
        view.dispatch(deflt());
      }
    }

    await el.updateComplete;
  };

  const press = (key: string, init?: KeyboardEventInit): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init });

    content().dispatchEvent(event);

    return event;
  };

  const waitForNames = (expected: string[]): Promise<void> =>
    vi.waitFor(() => {
      expect(isOpen()).to.be.true;
      expect(names()).to.deep.equal(expected);
    });

  const settle = (): Promise<unknown> => new Promise(resolve => setTimeout(resolve, 200));

  const create = async (
    value = '',
    mentionSource: MentionSource | undefined = search,
    withMentions = true
  ): Promise<void> => {
    source = spy(mentionSource);
    el = await fixture(html`
      <sl-rich-text-editor
        .features=${
          withMentions
            ? ['default', 'checklist', mentions.configure({ source: source })]
            : 'default'
        }
        .value=${value}></sl-rich-text-editor>
    `);

    el.focus();
    el.view!.dispatch(el.view!.state.tr.setSelection(TextSelection.atEnd(el.view!.state.doc)));
  };

  describe('value', () => {
    it('should keep a mention and count its text', async () => {
      await create(`<p>Ask ${badge} first</p>`);

      expect(el.value).to.equal(`<p>Ask ${badge} first</p>`);
      expect(el.characterCount).to.equal('Ask @Noor Jansen first'.length);
      expect(content().querySelector('.sl-mention')).to.have.attribute('contenteditable', 'false');
    });

    it('should show mentions as text without the feature', async () => {
      await create(`<p>Ask ${badge} first</p>`, search, false);

      expect(el.value).to.equal('<p>Ask @Noor Jansen first</p>');
    });

    it('should show who no longer exists without adding it to the value', async () => {
      await create(
        '<p><span data-mention="u_3" data-deleted>@Noor Jansen</span> <span data-mention="u_4" data-self>@Sam</span></p>'
      );

      const [deleted, self] = content().querySelectorAll('.sl-mention');

      expect(deleted).to.have.attribute('data-deleted');
      expect(deleted).to.have.trimmed.text('@Noor Jansen\u00a0(account no longer exists)');
      expect(self).to.have.attribute('data-self');
      expect(el.value).to.equal(
        `<p>${badge} <span class="sl-mention" data-mention="u_4">@Sam</span></p>`
      );
    });
  });

  describe('opening the list', () => {
    beforeEach(() => create());

    it('should show suggestions after an @', async () => {
      await type('@');
      await waitForNames(people.map(({ name }) => name));

      expect(source).to.have.been.calledOnce;
      expect(source.firstCall.args[0]).to.equal('');
    });

    it('should show who matches, with the first person highlighted', async () => {
      await type('Hello (@sa');
      await waitForNames(['Sanne de Vries', 'Samir Haddad', 'Sam', 'Sam Bakker']);

      expect(selected()).to.equal('Sanne de Vries');
      expect(list().querySelector('strong')).to.have.text('Sa');
      expect(list().querySelector('.sl-mention-description')).to.have.text('Teacher');
      expect(list().querySelector<Avatar>('sl-avatar')?.displayName).to.equal('Sanne de Vries');
    });

    it('should not open for an email address', async () => {
      await type('mail me@sa');
      await settle();

      expect(isOpen()).to.be.false;
      expect(source).not.to.have.been.called;
    });

    it('should not open when moving the caret into existing text', async () => {
      el.value = '<p>Ask @sa today</p>';
      el.view!.dispatch(
        el.view!.state.tr.setSelection(TextSelection.create(el.view!.state.doc, 8))
      );
      await settle();

      expect(isOpen()).to.be.false;
    });

    it('should open with the toolbar button, after a space', async () => {
      await type('Ask');
      mentionButton()!.click();
      await waitForNames(people.map(({ name }) => name));

      expect(content()).to.have.text('Ask @');
    });

    it('should open with the toolbar button when the text does not have the focus', async () => {
      content().blur();
      mentionButton()!.click();

      await waitForNames(people.map(({ name }) => name));
      expect(content().matches(':focus')).to.be.true;
    });

    it('should not tell that there is a list when the text is read-only', async () => {
      el.readonly = true;
      await el.updateComplete;

      expect(content()).not.to.have.attribute('aria-autocomplete');
    });

    it('should link the text to the list for assistive technology', async () => {
      expect(content()).to.have.attribute('aria-autocomplete', 'list');
      expect(content()).not.to.have.attribute('aria-controls');

      await type('@sam');
      await waitForNames(['Samir Haddad', 'Sam', 'Sam Bakker']);

      expect(list()).to.have.attribute('role', 'listbox');
      expect(content()).to.have.attribute('aria-controls', list().id);
      expect(content()).to.have.attribute('aria-activedescendant', list().children[0].id);

      press('ArrowDown');
      expect(content()).to.have.attribute('aria-activedescendant', list().children[1].id);

      press('Escape');
      expect(content()).not.to.have.attribute('aria-controls');
      expect(content()).not.to.have.attribute('aria-activedescendant');
    });

    it('should announce the number of people once typing pauses', async () => {
      const ariaNotify = spy(document, 'ariaNotify');

      try {
        await type('@noor');
        await vi.waitFor(() => expect(ariaNotify).to.have.been.calledOnce, 2000);

        expect(ariaNotify.firstCall.args[0]).to.equal('1 person found');
      } finally {
        ariaNotify.restore();
      }
    });

    it('should close when the text loses the focus', async () => {
      await type('@sa');
      await vi.waitFor(() => expect(isOpen()).to.be.true);
      content().blur();

      expect(isOpen()).to.be.false;
    });
  });

  describe('choosing', () => {
    beforeEach(() => create());

    ['Enter', 'Tab'].forEach(key =>
      it(`should insert the highlighted person with ${key}`, async () => {
        await type('Ask @sam');
        await waitForNames(['Samir Haddad', 'Sam', 'Sam Bakker']);
        press('ArrowUp');
        expect(selected()).to.equal('Sam Bakker');

        expect(press(key).defaultPrevented).to.be.true;

        expect(el.value).to.equal(
          '<p>Ask <span class="sl-mention" data-mention="u_5">@Sam Bakker</span> </p>'
        );
        expect(isOpen()).to.be.false;
      })
    );

    it('should insert a person before the checklist handles Enter', async () => {
      el.value =
        '<ul data-type="task-list"><li data-checked="false" data-task="a"><p>Ask</p></li></ul>';
      el.view!.dispatch(el.view!.state.tr.setSelection(TextSelection.atEnd(el.view!.state.doc)));
      await type(' @noor');
      await waitForNames(['Noor Jansen']);
      press('Enter');

      expect(content().querySelectorAll('li')).to.have.lengthOf(1);
      expect(el.value).to.contain(badge);
    });

    it('should insert a clicked person and keep the focus', async () => {
      await type('@sam');
      await waitForNames(['Samir Haddad', 'Sam', 'Sam Bakker']);
      await userEvent.click(list().children[1]);

      expect(el.value).to.equal('<p><span class="sl-mention" data-mention="u_4">@Sam</span> </p>');
      expect(content().matches(':focus')).to.be.true;
    });

    it('should bring the typed text back with one undo', async () => {
      await type('Ask @noor');
      await waitForNames(['Noor Jansen']);
      press('Enter');
      undo(el.view!.state, el.view!.dispatch);

      expect(el.value).to.equal('<p>Ask @noor</p>');
    });

    it('should keep the formatting of the text around it', async () => {
      el.value = '<p><strong>Ask</strong></p>';
      el.view!.dispatch(el.view!.state.tr.setSelection(TextSelection.atEnd(el.view!.state.doc)));
      await type(' @noor');
      await waitForNames(['Noor Jansen']);
      press('Enter');

      expect(el.value).to.equal(`<p><strong>Ask ${badge} </strong></p>`);
    });
  });

  describe('typing the full name', () => {
    beforeEach(() => create());

    it('should make a badge after a space or punctuation', async () => {
      await type('Ask @noor jansen');
      await waitForNames(['Noor Jansen']);
      await type(',');

      expect(el.value).to.equal(`<p>Ask ${badge},</p>`);
    });

    it('should make a badge when the results come in after the name', async () => {
      await type('Ask @Noor Jansen ');

      await vi.waitFor(() => expect(el.value).to.equal(`<p>Ask ${badge} </p>`));
      expect(isOpen()).to.be.false;
    });

    it('should make a badge when the user has already typed on', async () => {
      await create('', async (query, options) => {
        await new Promise(resolve => setTimeout(resolve, 50));

        return await search(query, options);
      });
      await type('Ask @Noor Jansen, and then');

      await vi.waitFor(() => expect(el.value).to.equal(`<p>Ask ${badge}, and then</p>`));
      await type('!');
      expect(el.value).to.equal(`<p>Ask ${badge}, and then!</p>`);
    });

    it('should leave the text when Escape was pressed before the results came in', async () => {
      const answers: Array<(users: MentionUser[]) => void> = [];

      await create('', () => new Promise(resolve => answers.push(resolve)));
      await type('@Noor Jansen ');
      el.view!.dispatch(el.view!.state.tr.setMeta(mentionsKey, 'dismiss'));
      answers.forEach(answer => answer([people[2]]));
      await settle();

      expect(el.value).to.equal('<p>@Noor Jansen </p>');
    });

    it('should wait when another name starts the same', async () => {
      await type('@Sam');
      await waitForNames(['Samir Haddad', 'Sam', 'Sam Bakker']);
      await type(' ');
      await settle();

      expect(el.value).to.equal('<p>@Sam </p>');
      expect(isOpen()).to.be.true;
    });
  });

  describe('changing your mind', () => {
    it('should leave the text and stay closed after Escape', async () => {
      await create();

      const onKeydown = spy();
      el.addEventListener('keydown', onKeydown);

      await type('@sa');
      await vi.waitFor(() => expect(isOpen()).to.be.true);

      expect(press('Escape').defaultPrevented).to.be.true;
      expect(onKeydown).not.to.have.been.called;
      expect(isOpen()).to.be.false;

      await type('n');
      await settle();
      expect(isOpen()).to.be.false;
      expect(el.value).to.equal('<p>@san</p>');

      await type(' @noor');
      await waitForNames(['Noor Jansen']);
    });

    it('should select a badge with Backspace, and remove it with a second one', async () => {
      await create(`<p>Ask ${badge}</p>`);

      press('Backspace');
      expect(content().querySelector('.sl-mention')).to.have.class('ProseMirror-selectednode');
      expect(el.value).to.contain(badge);

      press('Backspace');
      expect(el.value).to.equal('<p>Ask </p>');
    });
  });

  describe('without results', () => {
    it('should say that no one is found, until the next space', async () => {
      await create();
      await type('@xyz');
      await vi.waitFor(() => expect(list()).to.have.text('No one found'));
      expect(isOpen()).to.be.true;

      await type(' ');
      expect(isOpen()).to.be.false;
    });

    it('should only say that it is searching when that takes a while', async () => {
      await create('', () => new Promise(() => {}));
      await type('@sa');
      await settle();
      expect(isOpen()).to.be.false;

      await vi.waitFor(() => expect(list()).to.have.text('Searching…'));
      expect(isOpen()).to.be.true;
    });

    it('should say when loading fails, and try again after more typing', async () => {
      const error = stub(console, 'error');

      try {
        let fail = true;

        await create('', async (query, options) => {
          if (fail) {
            throw new Error('Offline');
          }

          return await search(query, options);
        });
        await type('@noo');
        await vi.waitFor(() => expect(list()).to.have.text("Can't load people"));
        expect(error).to.have.been.calledOnce;

        fail = false;
        await type('r');
        await waitForNames(['Noor Jansen']);
      } finally {
        error.restore();
      }
    });

    it('should ignore an answer that is no longer needed', async () => {
      const answers: Array<(users: MentionUser[]) => void> = [];

      await create('', () => new Promise(resolve => answers.push(resolve)));
      await type('@s');
      await vi.waitFor(() => expect(answers).to.have.lengthOf(1));
      await type('am');
      await vi.waitFor(() => expect(answers).to.have.lengthOf(2));

      expect((source.firstCall.args[1] as { signal: AbortSignal }).signal.aborted).to.be.true;

      answers[1]([people[4]]);
      await waitForNames(['Sam Bakker']);
      answers[0]([people[0]]);
      await settle();

      expect(names()).to.deep.equal(['Sam Bakker']);
    });
  });

  it('should warn and keep plain text without a source', async () => {
    const warn = stub(console, 'warn');

    try {
      el = await fixture(html`
        <sl-rich-text-editor .features=${['default', mentions]}></sl-rich-text-editor>
      `);
      el.focus();
      await type('@sa');
      await settle();

      expect(warn).to.have.been.calledOnce;
      expect(isOpen()).to.be.false;
      expect(el.value).to.equal('<p>@sa</p>');
      expect(mentionButton()).to.have.attribute('disabled');
    } finally {
      warn.restore();
    }
  });

  it('should show the list in full screen', async () => {
    await create();
    el.allowFullscreen = true;
    await el.enterFullscreen();
    await type('@noor');
    await waitForNames(['Noor Jansen']);

    const { left, top } = list().children[0].getBoundingClientRect();

    // Not hidden behind the dialog, and not inert
    expect(list().contains(document.elementFromPoint(left + 5, top + 5))).to.be.true;

    press('Escape');
    expect(el.fullscreen).to.be.true;
  });

  describe('touch', () => {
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

      await create();
    });

    afterEach(() => matchMedia.restore());

    it('should show the list right above the docked toolbar', async () => {
      await el.updateComplete;
      await type('@sam');
      await waitForNames(['Samir Haddad', 'Sam', 'Sam Bakker']);

      const toolbar = el.renderRoot.querySelector('[part="toolbar"]')!.getBoundingClientRect(),
        rect = list().getBoundingClientRect();

      expect(rect.bottom).to.be.closeTo(toolbar.top - 8, 1);
      expect(rect.width).to.be.closeTo(toolbar.width - 16, 1);
    });

    it('should put the mention button first', () => {
      expect(mentionButton()).to.exist;
      expect(el.renderRoot.querySelector('[data-toolbar-item]')).to.equal(mentionButton());
    });
  });
});

describe('mentions that are found late', () => {
  ['blur', 'readonly'].forEach(reason => {
    it(`should not add a mention after ${reason}`, async () => {
      let resolve!: (users: MentionUser[]) => void;

      const users = [{ id: '1', name: 'Noor' }],
        source = () => new Promise<MentionUser[]>(res => (resolve = res)),
        el = await fixture<RichTextEditor>(html`
          <sl-rich-text-editor
            .features=${['default', mentions.configure({ source })]}></sl-rich-text-editor>
        `);

      el.focus();
      '@Noor '.split('').forEach(char => el.view!.dispatch(el.view!.state.tr.insertText(char)));
      expect(resolve).to.be.a('function');

      if (reason === 'blur') {
        el.querySelector<HTMLElement>('.sl-rich-text-editor-content')!.blur();
      } else {
        el.readonly = true;
        await el.updateComplete;
      }

      resolve(users);
      await new Promise(done => setTimeout(done));

      expect(el.view!.state.doc.textContent).to.equal('@Noor ');
      expect(
        el.querySelector<HTMLElement>('.sl-rich-text-editor-content')!.querySelector('.sl-mention')
      ).not.to.exist;
    });
  });
});
