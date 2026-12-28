import { configureLocalization } from '@lit/localize';
import '@sl-design-system/dialog/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type NotificationButton } from './notification-button.js';
import { type NotificationStack } from './notification-stack.js';
import { Notification, NotificationStore } from './notification-store.js';
import { type NotificationElement } from './notification.js';
import './register.js';

describe('sl-notification-stack', () => {
  let el: NotificationStack, store: NotificationStore;

  const notifications = (): NotificationElement[] =>
    Array.from(el.renderRoot.querySelectorAll('sl-notification'));

  const visible = (): NotificationElement[] => notifications().filter(n => !n.hidden);

  beforeEach(async () => {
    store = new NotificationStore();
    el = await fixture(html`<sl-notification-stack .store=${store}></sl-notification-stack>`);
  });

  afterEach(() => {
    el.remove();
  });

  it('should be a manual popover', () => {
    expect(el).to.have.attribute('popover', 'manual');
  });

  it('should be a landmark region', () => {
    expect(el.elementInternals.role).to.equal('region');
    expect(el.elementInternals.ariaLabel).to.equal('Notifications');
  });

  it('should not be open without notifications', () => {
    expect(el.matches(':popover-open')).to.be.false;
    expect(el.hasNotifications).to.be.false;
  });

  it('should show a notification when one is added', async () => {
    store.add({ label: 'Saved' });
    await el.updateComplete;

    expect(el.matches(':popover-open')).to.be.true;
    expect(notifications()).to.have.length(1);
    expect(notifications()[0].label).to.equal('Saved');
  });

  it('should pile timed notifications with only the newest in front', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Two' });
    store.add({ label: 'Three' });
    await el.updateComplete;

    expect(visible().map(n => n.label)).to.deep.equal(['Three']);
    expect(el.renderRoot.querySelectorAll('.edge')).to.have.length(2);
  });

  it('should only run the timer of the front notification', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    const [back, front] = notifications();

    expect(back.suspended).to.be.true;
    expect(front.suspended).to.be.false;
  });

  it('should never pile errors or notifications with an action', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Oops', variant: 'error' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    expect(visible().map(n => n.label)).to.deep.equal(['Oops', 'Two']);
  });

  it('should expand on pointer enter and stop all timers', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    el.renderRoot.querySelector('[part="pile"]')!.dispatchEvent(new PointerEvent('pointerenter'));
    await el.updateComplete;

    expect(el.expanded).to.be.true;
    expect(el.matches(':state(expanded)')).to.be.true;
    expect(visible().map(n => n.label)).to.deep.equal(['One', 'Two']);
    expect(notifications().every(n => n.suspended)).to.be.true;
  });

  it('should not expand when the pointer is over the errors', async () => {
    store.add({ label: 'One' });
    store.add({ label: 'Oops', variant: 'error' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    el.renderRoot
      .querySelector('[part="persistent"]')!
      .dispatchEvent(new PointerEvent('pointerenter'));
    el.dispatchEvent(new PointerEvent('pointerenter'));
    await el.updateComplete;

    expect(el.expanded).to.be.false;
    expect(visible().map(n => n.label)).to.deep.equal(['Oops', 'Two']);
  });

  it('should let the errors scroll when they need more than half the screen', async () => {
    Array.from({ length: 20 }, (_, i) => store.add({ label: `Error ${i}`, variant: 'error' }));
    await el.updateComplete;

    const persistent = el.renderRoot.querySelector<HTMLElement>('[part="persistent"]')!;

    expect(persistent.scrollHeight).to.be.greaterThan(persistent.clientHeight);

    // The notifications keep their size; they aren't squeezed to fit
    notifications().forEach(n => expect(n.offsetHeight).to.be.at.least(n.scrollHeight));
    expect(persistent.getBoundingClientRect().height).to.be.at.most(innerHeight / 2 + 32 + 1);
  });

  it('should show at most max-visible notifications with a "View all" button when expanded', async () => {
    const button = document.createElement('sl-notification-button');
    button.store = store;
    document.body.append(button);

    el.maxVisible = 2;
    ['One', 'Two', 'Three', 'Four'].forEach(label => store.add({ label }));
    el.expand();
    await el.updateComplete;

    expect(visible().map(n => n.label)).to.deep.equal(['Three', 'Four']);
    expect(el.renderRoot.querySelector('[part="more"]')).to.have.trimmed.text('2 more · View all');

    button.remove();
  });

  it('should not show a "View all" button without a notification button to open', async () => {
    el.maxVisible = 2;
    ['One', 'Two', 'Three', 'Four'].forEach(label => store.add({ label }));
    el.expand();
    await el.updateComplete;

    expect(el.renderRoot.querySelector('[part="more"]')).not.to.exist;
  });

  it('should have a single tab stop on the newest notification', async () => {
    store.add({ label: 'Oops', variant: 'error' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    const [error, two] = visible();

    expect(error.tabIndex).to.equal(-1);
    expect(two.tabIndex).to.equal(0);
  });

  it('should move focus between notifications with the arrow keys', async () => {
    store.add({ label: 'Oops', variant: 'error' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    const [error, two] = visible();

    two.focus();
    two.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true })
    );

    expect(el.shadowRoot?.activeElement).to.equal(error);
    expect(error.tabIndex).to.equal(0);
    expect(two.tabIndex).to.equal(-1);
  });

  it('should remove a notification once it is dismissed', async () => {
    const n = store.add({ label: 'Saved' });
    await el.updateComplete;

    n.dismiss();
    await el.updateComplete;

    // Reduced motion is on in the test runner, so it leaves without an animation
    await new Promise(resolve => setTimeout(resolve));
    await el.updateComplete;

    expect(notifications()).to.have.length(0);
    expect(el.matches(':popover-open')).to.be.false;
  });

  it('should move focus to the next notification when the focused one is closed', async () => {
    store.add({ label: 'Oops', variant: 'error' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    const [error, two] = visible();

    error.focus();
    error.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(el.shadowRoot?.activeElement).to.equal(two);
  });

  it('should move focus to the next notification when the focused one is dismissed by code', async () => {
    const n = store.add({ label: 'Oops', variant: 'error' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    const [error, two] = visible();

    error.focus();
    n.dismiss();
    await el.updateComplete;

    expect(el.shadowRoot?.activeElement).to.equal(two);

    // It is still there once the other one has been removed
    await new Promise(resolve => setTimeout(resolve));
    await el.updateComplete;

    expect(notifications()).to.have.length(1);
    expect(el.shadowRoot?.activeElement).to.equal(two);
  });

  it('should return focus when code dismisses the last notification while it has focus', async () => {
    const button = document.createElement('button');
    document.body.append(button);

    const n = store.add({ label: 'Oops', variant: 'error' });
    await el.updateComplete;

    button.focus();
    visible()[0].focus();
    n.dismiss();
    await el.updateComplete;

    expect(document.activeElement).to.equal(button);

    button.remove();
  });

  it('should not trade places with another stack at the end of the body', async () => {
    const other = document.createElement('sl-notification-stack'),
      last = document.createElement('div');

    document.body.append(el, other);

    const append = spy(document.body, 'append');

    try {
      last.className = 'last';
      document.body.appendChild(last);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(append.callCount).to.be.at.most(2);
      expect(document.body.lastElementChild).to.match('sl-notification-stack');
      expect(last.nextElementSibling).to.match('sl-notification-stack');
    } finally {
      append.restore();
      other.remove();
      last.remove();
    }
  });

  it('should insert a stack for the default store next to a stack with its own store', () => {
    const added = (): NotificationStack[] =>
      Array.from(document.querySelectorAll('sl-notification-stack')).filter(
        stack => stack.store === Notification.store
      );

    expect(added()).to.have.length(0);

    try {
      Notification.add({ label: 'One' });
      expect(added()).to.have.length(1);

      Notification.add({ label: 'Two' });
      expect(added()).to.have.length(1);
    } finally {
      Notification.clear();
      added().forEach(stack => stack.remove());
    }
  });

  it('should update the label of the region when the locale changes', async () => {
    const { setLocale } = configureLocalization({
      sourceLocale: 'en',
      targetLocales: ['nl'],
      loadLocale: () => Promise.resolve({ templates: { 'sl.notification.title': 'Meldingen' } })
    });

    try {
      await setLocale('nl');
      await el.updateComplete;

      expect(el.elementInternals.ariaLabel).to.equal('Meldingen');
    } finally {
      await setLocale('en');
    }
  });

  it('should remove the notifications once they are all marked as read', async () => {
    store.add({ label: 'Oops', variant: 'error' });
    store.add({ label: 'Two' });
    await el.updateComplete;

    store.markAllRead();
    await el.updateComplete;

    // Reduced motion is on in the test runner, so they leave without an animation
    await new Promise(resolve => setTimeout(resolve));
    await el.updateComplete;

    expect(notifications()).to.have.length(0);
    expect(el.matches(':popover-open')).to.be.false;
  });

  describe('available space', () => {
    let button: NotificationButton;

    /** Waits until the stack has scrolled a notification into view. */
    const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 350));

    const fill = async (): Promise<void> => {
      Array.from({ length: 12 }, (_, i) => store.add({ label: `Error ${i}`, variant: 'error' }));
      Array.from({ length: 12 }, (_, i) => store.add({ label: `Timed ${i}` }));
      el.maxVisible = 12;
      el.expand();
      await el.updateComplete;
      await settle();
    };

    const expectInView = (n: NotificationElement): void => {
      const rect = n.getBoundingClientRect(),
        container = n.parentElement!.getBoundingClientRect();

      expect(rect.top).to.be.at.least(Math.max(0, container.top));
      expect(rect.bottom).to.be.at.most(Math.min(innerHeight, container.bottom));
    };

    beforeEach(async () => {
      button = document.createElement('sl-notification-button');
      button.store = store;
      button.style.cssText = 'position: fixed; inset: 16px 16px auto auto;';
      document.body.append(button);
      await button.updateComplete;
    });

    afterEach(() => button.remove());

    it('should stay below a button at the top', async () => {
      await fill();

      expect(el.getBoundingClientRect().top).to.be.at.least(button.getBoundingClientRect().bottom);
      visible().forEach(n => expect(n.offsetHeight).to.be.at.least(n.scrollHeight));
    });

    it('should stay above a button at the bottom', async () => {
      button.style.inset = 'auto 16px 16px auto';
      await fill();

      expect(el.getBoundingClientRect().bottom).to.be.at.most(button.getBoundingClientRect().top);
      expect(el.getBoundingClientRect().top).to.be.at.least(0);
    });

    it('should stay below the button when positioned at the top', async () => {
      el.position = 'top-end';
      await fill();

      expect(el.getBoundingClientRect().top).to.be.at.least(button.getBoundingClientRect().bottom);
      expect(el.getBoundingClientRect().bottom).to.be.at.most(innerHeight);
    });

    it('should use all space when the button is out of the way', async () => {
      button.style.translate = '0 -200px';
      await fill();

      expect(el.style.getPropertyValue('--_clear-start')).to.equal('');
      expect(el.getBoundingClientRect().top).to.be.within(0, 40);
    });

    it('should start at the newest notifications', async () => {
      await fill();

      expectInView(visible().find(n => n.label === 'Timed 11')!);
    });

    it('should scroll a new error into view', async () => {
      Array.from({ length: 12 }, (_, i) => store.add({ label: `Error ${i}`, variant: 'error' }));
      await el.updateComplete;
      await settle();

      expectInView(visible().find(n => n.label === 'Error 11')!);
    });

    it('should keep the notification with focus fully in view', async () => {
      await fill();

      for (const label of ['Error 0', 'Error 6', 'Timed 0', 'Timed 11']) {
        const n = visible().find(v => v.label === label)!;

        n.focus();
        await settle();

        expectInView(n);
      }
    });
  });

  describe('modal dialogs', () => {
    let dialog: HTMLDialogElement;

    beforeEach(() => {
      dialog = document.createElement('dialog');
      document.body.append(dialog);
    });

    afterEach(() => {
      dialog.remove();
    });

    it('should move into a modal dialog and stay open', async () => {
      store.add({ label: 'Saved' });
      await el.updateComplete;

      dialog.showModal();
      dialog.dispatchEvent(
        new CustomEvent('sl-dialog-toggle', {
          bubbles: true,
          composed: true,
          detail: { dialog, open: true }
        })
      );

      expect(el.parentElement).to.equal(dialog);
      expect(el.matches(':popover-open')).to.be.true;
    });

    it('should move back home when the dialog closes', async () => {
      const home = el.parentElement;

      store.add({ label: 'Saved' });
      await el.updateComplete;

      dialog.showModal();
      dialog.dispatchEvent(
        new CustomEvent('sl-dialog-toggle', {
          bubbles: true,
          composed: true,
          detail: { dialog, open: true }
        })
      );

      dialog.close();
      await new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));

      expect(el.parentElement).to.equal(home);
      expect(el.matches(':popover-open')).to.be.true;
    });

    it('should stay in a dialog that is opened again before its close event', async () => {
      store.add({ label: 'Saved' });
      await el.updateComplete;

      const toggle = (): boolean =>
        dialog.dispatchEvent(
          new CustomEvent('sl-dialog-toggle', {
            bubbles: true,
            composed: true,
            detail: { dialog, open: true }
          })
        );

      dialog.showModal();
      toggle();

      dialog.close();
      dialog.showModal();
      toggle();
      await new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));

      expect(el.parentElement).to.equal(dialog);
      expect(el.matches(':popover-open')).to.be.true;

      // On top of the dialog, not behind it
      const { left, top } = visible()[0].getBoundingClientRect();
      expect(document.elementFromPoint(left + 5, top + 5)).to.equal(el);

      // It still notices the dialog closing for real
      dialog.close();
      await new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));

      expect(el.parentElement).not.to.equal(dialog);
    });

    it('should not emit the sl-close of a notification on the dialog it is in', async () => {
      const slDialog = document.createElement('sl-dialog'),
        onClose = spy();

      document.body.append(slDialog);
      await slDialog.updateComplete;

      slDialog.addEventListener('sl-close', onClose);
      slDialog.showModal();

      store.add({ label: 'Saved' });
      await el.updateComplete;

      expect(slDialog.shadowRoot?.contains(el)).to.be.true;

      visible()[0].close('user');

      expect(onClose).not.to.have.been.called;

      slDialog.remove();
      await new Promise(resolve => setTimeout(resolve));
    });

    it('should not follow dialogs when follow-dialogs is false', async () => {
      el.followDialogs = 'false';
      store.add({ label: 'Saved' });
      await el.updateComplete;

      dialog.showModal();
      dialog.dispatchEvent(
        new CustomEvent('sl-dialog-toggle', {
          bubbles: true,
          composed: true,
          detail: { dialog, open: true }
        })
      );

      expect(el.parentElement).not.to.equal(dialog);
    });
  });

  describe('notification manager', () => {
    let button: NotificationButton;

    beforeEach(async () => {
      button = document.createElement('sl-notification-button');
      button.store = store;
      document.body.append(button);
      await button.updateComplete;

      store.add({ label: 'Saved' });
      await el.updateComplete;
    });

    afterEach(() => button.remove());

    it('should hide while the manager is open', async () => {
      await button.show();

      expect(el.matches(':popover-open')).to.be.false;
      expect(el.parentElement).not.to.equal(button.dialog);
    });

    it('should show the active notifications again when the manager closes', async () => {
      await button.show();

      const closed = new Promise(resolve =>
        button.dialog!.addEventListener('close', resolve, { once: true })
      );
      button.hide();
      await closed;

      expect(el.matches(':popover-open')).to.be.true;
      expect(visible().map(n => n.label)).to.deep.equal(['Saved']);
    });

    it('should not show again when all notifications were marked as read', async () => {
      await button.show();
      store.markAllRead();

      const closed = new Promise(resolve =>
        button.dialog!.addEventListener('close', resolve, { once: true })
      );
      button.hide();
      await closed;
      await new Promise(resolve => setTimeout(resolve, 500));

      expect(el.matches(':popover-open')).to.be.false;
    });

    it('should announce new notifications in the manager while it is open', async () => {
      await button.show();

      const ariaNotify = spy();
      Object.assign(button.dialog!, { ariaNotify });

      store.add({ label: 'Uploaded' });
      await el.updateComplete;
      await el.updateComplete;

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify.firstCall.args[0]).to.match(/^Uploaded/);
    });
  });

  describe('announcements', () => {
    let ariaNotify: SinonSpy<[string, { priority: 'normal' | 'high' }?], void>;

    beforeEach(() => {
      ariaNotify = spy((_text: string, _options?: { priority: 'normal' | 'high' }): void => {});
      Object.assign(el, { ariaNotify });
    });

    it('should announce a new notification with ariaNotify', async () => {
      store.add({ label: 'Saved', description: 'Your changes are saved' });
      await el.updateComplete;
      await el.updateComplete;

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify.firstCall.args[0]).to.match(/^Saved\. Your changes are saved/);
      expect(ariaNotify.firstCall.args[1]).to.deep.equal({ priority: 'normal' });
    });

    it('should announce errors with a high priority', async () => {
      store.add({ label: 'Failed', variant: 'error' });
      await el.updateComplete;
      await el.updateComplete;

      expect(ariaNotify.firstCall.args[1]).to.deep.equal({ priority: 'high' });
    });

    it('should announce each new notification', async () => {
      store.add({ label: 'One' });
      await el.updateComplete;
      store.add({ label: 'Two' });
      await el.updateComplete;
      await el.updateComplete;

      expect(ariaNotify.args.map(([text]) => text.split('.')[0])).to.deep.equal(['One', 'Two']);
    });
  });
});
