import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type Button } from '@sl-design-system/button';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type NotificationButton } from './notification-button.js';
import { type NotificationList } from './notification-list.js';
import { type NotificationManager } from './notification-manager.js';
import { NotificationStore } from './notification-store.js';
import './register.js';

describe('sl-notification-button', () => {
  let el: NotificationButton, store: NotificationStore;

  beforeEach(async () => {
    store = new NotificationStore();
    el = await fixture(html`<sl-notification-button .store=${store}></sl-notification-button>`);
  });

  it('should not show a badge without unread notifications', () => {
    expect(el.renderRoot.querySelector('sl-badge')).not.to.exist;
    expect(
      el.renderRoot.querySelector('sl-button')?.renderRoot.querySelector('button')
    ).to.have.attribute('aria-label', 'Notifications');
  });

  it('should show the unread count', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    expect(el.count).to.equal(2);
    expect(el.renderRoot.querySelector('sl-badge')).to.have.trimmed.text('2');
    expect(el.renderRoot.querySelector('sl-badge')).to.have.attribute('aria-hidden', 'true');
    expect(
      el.renderRoot.querySelector('sl-button')?.renderRoot.querySelector('button')
    ).to.have.attribute('aria-label', 'Notifications, 2 unread');
  });

  it('should cap the count at max-count', async () => {
    el.maxCount = 2;
    ['One', 'Two', 'Three'].forEach(label => store.add({ label }));
    await el.updateComplete;

    expect(el.renderRoot.querySelector('sl-badge')).to.have.trimmed.text('2+');
    expect(
      el.renderRoot.querySelector('sl-button')?.renderRoot.querySelector('button')
    ).to.have.attribute('aria-label', 'Notifications, more than 2 unread');
  });

  describe('manager', () => {
    /** Resolves once the manager has closed; the native `close` event is asynchronous. */
    const closed = (): Promise<Event> =>
      new Promise(resolve => el.addEventListener('sl-close', resolve, { once: true }));

    afterEach(() => {
      el.hide();
    });

    it('should be closed by default', () => {
      expect(el.open).not.to.be.true;
      expect(el.dialog?.open).to.be.false;
    });

    it('should show the manager in a modal popover with a close button on a wide screen', async () => {
      const onOpen = spy();
      el.addEventListener('sl-open', onOpen);

      await el.show();

      expect(el.open).to.be.true;
      expect(el).to.have.attribute('open');
      expect(el.matches(':state(expanded)')).to.be.true;
      expect(el.mode).to.equal('popover');
      expect(el.dialog?.matches(':modal')).to.be.true;
      expect(el.dialog).not.to.have.attribute('popover');
      expect(el.managerElement?.closable).to.be.true;
      expect(onOpen).to.have.been.calledOnce;
    });

    it('should focus the heading of the manager when opened', async () => {
      await el.show();

      const manager = el.managerElement!;
      expect(manager.shadowRoot?.activeElement).to.equal(manager.renderRoot.querySelector('h2'));
    });

    it('should show the manager in a modal drawer below drawer-below', async () => {
      el.drawerBelow = 4000;
      await el.show();

      expect(el.mode).to.equal('drawer');
      expect(el.dialog?.matches(':modal')).to.be.true;
      expect(el.managerElement?.closable).to.be.true;
    });

    it('should keep the position of the popover while it closes', async () => {
      await el.show();
      await new Promise(resolve => setTimeout(resolve, 100));

      const { insetBlockStart, insetInlineStart } = el.dialog!.style;
      expect(insetInlineStart).not.to.equal('');

      el.hide();
      await new Promise(resolve => setTimeout(resolve, 50));

      // It fades out where it was, instead of jumping to the top left corner
      expect(el.open).to.be.false;
      expect(el.dialog?.style.insetInlineStart).to.equal(insetInlineStart);
      expect(el.dialog?.style.insetBlockStart).to.equal(insetBlockStart);
    });

    it('should fit the screen in drawer and full screen mode after being a popover', async () => {
      await el.show();
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.dialog?.style.insetInlineStart).not.to.equal('');

      el.hide();
      await new Promise(resolve => setTimeout(resolve, 300));

      for (const mode of ['drawer', 'fullscreen'] as const) {
        el.drawerBelow = 4000;
        el.fullscreenBelow = mode === 'fullscreen' ? 4000 : undefined;
        await el.show();
        await new Promise(resolve => setTimeout(resolve, 300));

        const rect = el.dialog!.getBoundingClientRect();

        expect(el.mode).to.equal(mode);
        expect(el.dialog).not.to.have.attribute('actual-placement');
        expect(el.dialog?.style.insetInlineStart).to.equal('');
        expect(el.dialog?.style.insetBlockStart).to.equal('');
        expect(rect.left).to.be.at.least(0);
        expect(rect.right).to.be.at.most(innerWidth + 1);
        expect(rect.top).to.equal(0);

        el.hide();
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    });

    it('should show the manager full screen below fullscreen-below', async () => {
      el.fullscreenBelow = 4000;
      await el.show();

      expect(el.mode).to.equal('fullscreen');
      expect(el.dialog?.matches(':modal')).to.be.true;
    });

    it('should close when the close button of the manager is used', async () => {
      el.drawerBelow = 4000;
      await el.show();
      await el.managerElement?.updateComplete;

      const onClosed = closed();
      el.managerElement?.renderRoot.querySelector<HTMLElement>('sl-button.close')?.click();
      await onClosed;

      expect(el.open).to.be.false;
    });

    it('should close the popover with the close button of the manager', async () => {
      await el.show();
      await el.managerElement?.updateComplete;

      const onClosed = closed();
      el.managerElement?.renderRoot.querySelector<HTMLElement>('sl-button.close')?.click();
      await onClosed;

      expect(el.open).to.be.false;
      expect(el.shadowRoot?.activeElement).to.equal(el.button);
    });

    it('should close the popover with Escape', async () => {
      await el.show();

      const onClosed = closed();
      await userEvent.keyboard('{Escape}');
      await onClosed;

      expect(el.open).to.be.false;
    });

    it('should close the popover when clicking outside it', async () => {
      await el.show();
      await new Promise(resolve => setTimeout(resolve, 100));

      const rect = el.dialog!.getBoundingClientRect();
      expect(rect.left).to.be.above(1);

      el.dialog?.dispatchEvent(
        new MouseEvent('click', { bubbles: true, clientX: 1, clientY: innerHeight - 1 })
      );
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.open).to.be.false;
    });

    it('should keep focus inside the popover', async () => {
      const outside = document.createElement('button');
      document.body.append(outside);

      await el.show();
      outside.focus();

      expect(document.activeElement).not.to.equal(outside);

      outside.remove();
    });

    it('should not open when it is closed again right away', async () => {
      const onOpen = spy();
      el.addEventListener('sl-open', onOpen);

      const shown = el.show();
      el.hide();
      await shown;

      expect(el.open).to.be.false;
      expect(el.dialog?.open).to.be.false;
      expect(onOpen).not.to.have.been.called;
    });

    it('should be closed after it is removed while open', async () => {
      const parent = el.parentElement!;

      await el.show();
      el.remove();

      expect(el.open).to.be.false;
      expect(el.dialog?.open).to.be.false;

      parent.append(el);
      await el.updateComplete;

      expect(el).not.to.have.attribute('open');
      expect(el.dialog?.open).to.be.false;

      await el.show();

      expect(el.dialog?.matches(':modal')).to.be.true;
    });

    it('should not open when it is removed before it could', async () => {
      const shown = el.show();
      el.remove();
      await shown;

      expect(el.open).to.be.false;
      expect(el.dialog?.open).not.to.be.true;
    });

    it('should keep the notifications hidden when the manager changes mode while open', async () => {
      const stack = document.createElement('sl-notification-stack'),
        onClose = spy(),
        width = innerWidth,
        height = innerHeight;

      stack.store = store;
      document.body.append(stack);
      store.add({ label: 'Oops', variant: 'error' });
      await stack.updateComplete;

      try {
        await page.viewport(1200, 800);
        el.addEventListener('sl-close', onClose);
        await el.show();

        expect(el.mode).to.equal('popover');
        expect(stack.matches(':popover-open')).to.be.false;

        await page.viewport(800, 800);
        await vi.waitFor(() => expect(el.mode).to.equal('drawer'));

        // Give the queued close event of the popover time to arrive
        await new Promise(resolve => setTimeout(resolve, 100));

        expect(el.open).to.be.true;
        expect(el.dialog?.matches(':modal')).to.be.true;
        expect(stack.matches(':popover-open')).to.be.false;
        expect(onClose).not.to.have.been.called;

        const onClosed = closed();
        el.hide();
        await onClosed;

        expect(stack.parentElement).to.equal(document.body);
        expect(stack.matches(':popover-open')).to.be.true;
      } finally {
        stack.remove();
        await page.viewport(width, height);
      }
    });

    describe('links', () => {
      // Handle the link like the router of a single-page app
      const onLink = (event: Event): void => event.preventDefault();

      const link = (): HTMLAnchorElement =>
        el.managerElement!.list!.renderRoot.querySelector<HTMLAnchorElement>('a.action')!;

      beforeEach(async () => {
        document.addEventListener('click', onLink);

        store.add({ label: 'Saved', action: { label: 'View', href: '/view' } });
        await el.show();
        await el.managerElement!.list!.updateComplete;
      });

      afterEach(() => document.removeEventListener('click', onLink));

      it('should close when a link is followed', async () => {
        const onClosed = closed();
        link().click();
        await onClosed;

        expect(el.open).to.be.false;
      });

      it('should close when a link is followed by clicking its row', async () => {
        const onClosed = closed();
        link().closest('li')!.click();
        await onClosed;

        expect(el.open).to.be.false;
      });

      it('should stay open when the link opens in a new tab', async () => {
        ['ctrlKey', 'metaKey', 'shiftKey'].forEach(key =>
          link().dispatchEvent(
            new MouseEvent('click', {
              bubbles: true,
              cancelable: true,
              composed: true,
              [key]: true
            })
          )
        );
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el.open).to.be.true;
        expect(el.dialog?.open).to.be.true;
      });
    });

    it('should toggle and emit sl-close once closed', async () => {
      const onClose = spy();
      el.addEventListener('sl-close', onClose);

      el.toggle();
      await new Promise(resolve => setTimeout(resolve));
      expect(el.open).to.be.true;

      el.toggle();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.open).to.be.false;
      expect(onClose).to.have.been.calledOnce;
    });
  });

  it('should update when notifications are read', async () => {
    const n = store.add({ label: 'One' });
    await el.updateComplete;

    n.markRead();
    await el.updateComplete;

    expect(el.count).to.equal(0);
    expect(el.renderRoot.querySelector('sl-badge')).not.to.exist;
  });
});

describe('sl-notification-list', () => {
  let el: NotificationList, store: NotificationStore;

  const rows = (): HTMLElement[] =>
    Array.from(el.renderRoot.querySelectorAll<HTMLElement>('[part~="row"]'));

  beforeEach(() => {
    store = new NotificationStore();
  });

  it('should show an empty state without unread notifications', async () => {
    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    expect(el.renderRoot.querySelector('[part="empty"]')).to.exist;
    expect(el.renderRoot.querySelector('[part="more"]')).not.to.exist;
  });

  it('should show the unread notifications, newest first', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Two' });

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    expect(
      rows().map(r => r.querySelector('.label')?.textContent?.replace(/\s+/g, ' ').trim())
    ).to.deep.equal(['Unread: Two', 'Unread: One']);
  });

  it('should load read notifications a page at a time', async () => {
    ['One', 'Two', 'Three'].forEach(label => store.add({ label }).markRead());
    store.add({ label: 'New' });

    el = await fixture(
      html`<sl-notification-list .store=${store} page-size="2"></sl-notification-list>`
    );

    expect(rows()).to.have.length(1);

    el.renderRoot.querySelector<HTMLElement>('[part="more"] sl-button')?.click();
    await el.updateComplete;

    expect(el.renderRoot.querySelector('[part="earlier"]')).to.exist;
    expect(rows()).to.have.length(3);
    expect(el.shadowRoot?.activeElement).to.equal(rows()[1]);

    el.renderRoot.querySelector<HTMLElement>('[part="more"] sl-button')?.click();
    await el.updateComplete;

    expect(rows()).to.have.length(4);
    expect(el.renderRoot.querySelector('[part="more"]')).not.to.exist;
    expect(el.renderRoot.querySelector('[part="end"]')).to.exist;
  });

  it('should keep rows in place when they are marked as read', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Two' });

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    el.markAllRead();
    await el.updateComplete;

    expect(rows()).to.have.length(2);
    expect(rows().some(r => r.classList.contains('unread'))).to.be.false;
  });

  it('should mark a row as read when clicked', async () => {
    const n = store.add({ label: 'One' });

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    rows()[0].click();

    expect(n.read).to.be.true;
  });

  it('should be a single tab stop with arrow key navigation', async () => {
    ['One', 'Two', 'Three'].forEach(label => store.add({ label }));

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    expect(rows().map(r => r.tabIndex)).to.deep.equal([0, -1, -1]);

    rows()[0].focus();
    rows()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await el.updateComplete;

    expect(el.shadowRoot?.activeElement).to.equal(rows()[2]);
    expect(rows().map(r => r.tabIndex)).to.deep.equal([-1, -1, 0]);

    rows()[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await el.updateComplete;

    expect(el.shadowRoot?.activeElement).to.equal(rows()[1]);
  });

  it('should keep a tab stop when the row that has it is removed', async () => {
    ['One', 'Two', 'Three'].forEach(label => store.add({ label }));

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    rows()[2].focus();
    await el.updateComplete;

    store.remove(store.all[2]);
    await el.updateComplete;

    expect(rows().map(r => r.tabIndex)).to.deep.equal([-1, 0]);
    expect(el.shadowRoot?.activeElement).to.equal(rows()[1]);
  });

  it('should not take focus when a row without focus is removed', async () => {
    ['One', 'Two'].forEach(label => store.add({ label }));

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    store.remove(store.all[0]);
    await el.updateComplete;

    expect(rows().map(r => r.tabIndex)).to.deep.equal([0]);
    expect(el.shadowRoot?.activeElement).to.be.null;
  });

  it('should have a button for an action without a link', async () => {
    const handler = spy(),
      n = store.add({ label: 'Oops', variant: 'error', action: { label: 'Try again', handler } });

    store.markAllRead();

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    // Still there after marking all as read, under "Earlier"
    el.renderRoot.querySelector<HTMLElement>('[part="more"] sl-button')?.click();
    await el.updateComplete;

    const button = rows()[0].querySelector<HTMLElement>('button.action')!;

    expect(button).to.have.trimmed.text('Try again');
    expect(rows()[0].getAttribute('aria-labelledby')).to.contain(`${n.id}-hint`);

    rows()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(el.shadowRoot?.activeElement).to.equal(button);

    button.click();
    expect(handler).to.have.been.calledOnceWith(n);
  });

  it('should not run an action without a link when the row is clicked', async () => {
    const handler = spy(),
      n = store.add({ label: 'Oops', variant: 'error', action: { label: 'Try again', handler } });

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);
    rows()[0].click();

    expect(n.read).to.be.true;
    expect(handler).not.to.have.been.called;
  });

  it('should name rows by all their information, in order', async () => {
    const n = store.add({
      label: 'Oops',
      description: 'Try again.',
      variant: 'error',
      action: { label: 'View', href: '#' }
    });

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    expect(rows()[0]).not.to.have.attribute('aria-describedby');
    expect(rows()[0]).to.have.attribute(
      'aria-labelledby',
      `${n.id}-label ${n.id}-time ${n.id}-description ${n.id}-hint`
    );
    expect(el.renderRoot.querySelector(`#${n.id}-label`)).to.contain.text('Oops');
    expect(el.renderRoot.querySelector(`#${n.id}-time`)).to.match('sl-relative-time');
    expect(el.renderRoot.querySelector(`#${n.id}-description`)).to.have.text('Try again.');
    expect(el.renderRoot.querySelector(`#${n.id}-hint`)).to.have.trimmed.text('Has action: View');
  });

  it('should only refer to information a row has', async () => {
    const n = store.add({ label: 'Saved' });

    el = await fixture(html`<sl-notification-list .store=${store}></sl-notification-list>`);

    expect(rows()[0]).to.have.attribute('aria-labelledby', `${n.id}-label ${n.id}-time`);
  });
});

describe('sl-notification-manager', () => {
  let el: NotificationManager, store: NotificationStore;

  beforeEach(async () => {
    store = new NotificationStore();
    store.add({ label: 'One' });

    el = await fixture(html`<sl-notification-manager .store=${store}></sl-notification-manager>`);
  });

  it('should render inline, with a heading and the list', () => {
    expect(el.renderRoot.querySelector('h2')).to.have.trimmed.text('Notifications');
    expect(el.renderRoot.querySelector('sl-notification-list')).to.exist;
    expect(el.renderRoot.querySelector('dialog')).not.to.exist;
  });

  it('should not have a close button by default', () => {
    expect(el.renderRoot.querySelector('sl-button.close')).not.to.exist;
  });

  it('should have a close button that emits sl-close when closable', async () => {
    const onClose = spy();
    el.addEventListener('sl-close', onClose);

    el.closable = true;
    await el.updateComplete;

    el.renderRoot.querySelector<HTMLElement>('sl-button.close')?.click();

    expect(onClose).to.have.been.calledOnce;
  });

  it('should mark all as read', () => {
    el.renderRoot.querySelector<HTMLElement>('[part="header"] sl-button')?.click();

    expect(store.unreadCount).to.equal(0);
  });

  it('should disable "Mark all as read" with aria-disabled when nothing is unread', async () => {
    const button = el.renderRoot.querySelector<Button>('[part="header"] sl-button')!,
      inner = button.renderRoot.querySelector('button');

    expect(inner).not.to.have.attribute('aria-disabled');

    store.markAllRead();
    await el.updateComplete;
    await button.updateComplete;

    // Not `disabled`, so it keeps focus
    expect(button).not.to.have.attribute('disabled');
    expect(inner).not.to.have.attribute('disabled');
    expect(inner).to.have.attribute('aria-disabled', 'true');

    // Enabled again, and no longer looking disabled, when a new notification arrives
    store.add({ label: 'Two' });
    await el.updateComplete;
    await button.updateComplete;

    expect(inner).not.to.have.attribute('aria-disabled');
  });

  it('should keep focus on "Mark all as read" after using it', async () => {
    const button = el.renderRoot.querySelector<Button>('[part="header"] sl-button')!;

    button.focus();
    button.renderRoot.querySelector('button')?.click();
    await el.updateComplete;
    await button.updateComplete;

    expect(store.unreadCount).to.equal(0);
    expect(el.shadowRoot?.activeElement).to.equal(button);
  });

  describe('announcements', () => {
    let ariaNotify: SinonSpy<Parameters<Document['ariaNotify']>>;

    beforeEach(() => {
      ariaNotify = spy(Document.prototype, 'ariaNotify');
    });

    afterEach(() => ariaNotify.restore());

    it('should announce that all notifications are marked as read', async () => {
      el.renderRoot.querySelector<HTMLElement>('[part="header"] sl-button')?.click();
      await el.updateComplete;

      await vi.waitFor(() =>
        expect(ariaNotify).to.have.been.calledWith('All notifications marked as read')
      );

      // Using it again does nothing, and announces nothing
      ariaNotify.resetHistory();
      el.renderRoot.querySelector<HTMLElement>('[part="header"] sl-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 300));

      expect(ariaNotify).not.to.have.been.called;
    });

    it('should not announce when marking all as read through the API', async () => {
      // Let announcements of earlier tests pass first
      await new Promise(resolve => setTimeout(resolve, 300));
      ariaNotify.resetHistory();

      el.markAllRead();
      await new Promise(resolve => setTimeout(resolve, 300));

      expect(store.unreadCount).to.equal(0);
      expect(ariaNotify).not.to.have.been.called;
    });
  });

  it('should focus the heading', () => {
    el.focusHeading();

    expect(el.shadowRoot?.activeElement).to.equal(el.renderRoot.querySelector('h2'));
  });
});
