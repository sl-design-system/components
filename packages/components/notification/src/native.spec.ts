import { type SinonStub, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type LocalNotificationsPlugin, isNativeAvailable, resetNative } from './native.js';
import { NotificationStore } from './notification-store.js';

type Permission = 'granted' | 'denied' | 'prompt';

type Plugin = LocalNotificationsPlugin;

interface FakePlugin {
  addListener: SinonStub<Parameters<Plugin['addListener']>, ReturnType<Plugin['addListener']>>;
  checkPermissions: SinonStub<[], ReturnType<Plugin['checkPermissions']>>;
  requestPermissions: SinonStub<[], ReturnType<Plugin['requestPermissions']>>;
  schedule: SinonStub<Parameters<Plugin['schedule']>, ReturnType<Plugin['schedule']>>;
}

const globals = globalThis as { Capacitor?: object };

/**
 * Pretends to run in Capacitor, optionally with the LocalNotifications plugin installed. Without
 * `core`, only the native bridge is there, as it is before `@capacitor/core` has been loaded.
 */
const fakeCapacitor = ({
  native = true,
  permission = 'granted',
  installed = true,
  core = true
}: {
  native?: boolean;
  permission?: Permission;
  installed?: boolean;
  core?: boolean;
} = {}): FakePlugin => {
  const plugin: FakePlugin = {
    addListener: stub<
      Parameters<Plugin['addListener']>,
      ReturnType<Plugin['addListener']>
    >().resolves({ remove: () => Promise.resolve() }),
    checkPermissions: stub<[], ReturnType<Plugin['checkPermissions']>>().resolves({
      display: permission
    }),
    requestPermissions: stub<[], ReturnType<Plugin['requestPermissions']>>().resolves({
      display: 'granted'
    }),
    schedule: stub<Parameters<Plugin['schedule']>, ReturnType<Plugin['schedule']>>().resolves({
      notifications: []
    })
  };

  globals.Capacitor = {
    isNativePlatform: () => native,
    isPluginAvailable: (name: string) => installed && name === 'LocalNotifications',
    ...(core
      ? { registerPlugin: () => plugin as unknown as LocalNotificationsPlugin }
      : { Plugins: installed ? { LocalNotifications: plugin } : {} })
  };

  return plugin;
};

/** The notification passed to `schedule()`. */
const scheduled = (
  plugin: FakePlugin
): Parameters<Plugin['schedule']>[0]['notifications'][number] =>
  plugin.schedule.firstCall.args[0].notifications[0];

/** Lets the permission check resolve. */
const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve));

describe('native notifications', () => {
  let store: NotificationStore;

  beforeEach(() => {
    resetNative();
    store = new NotificationStore();
  });

  afterEach(() => {
    delete globals.Capacitor;
    resetNative();
  });

  it('should not be available outside Capacitor', () => {
    expect(isNativeAvailable()).to.be.false;

    const notification = store.add({ label: 'Saved' });

    expect(notification.active).to.be.true;
  });

  it('should not be available in Capacitor on the web', () => {
    fakeCapacitor({ native: false });

    expect(isNativeAvailable()).to.be.false;
  });

  it('should not be available without the plugin', () => {
    fakeCapacitor({ installed: false });

    expect(isNativeAvailable()).to.be.false;
  });

  it('should use the plugin of the native bridge before Capacitor core is loaded', async () => {
    const plugin = fakeCapacitor({ core: false });

    expect(isNativeAvailable()).to.be.true;
    await settle();

    const notification = store.add({ label: 'Saved' });

    expect(plugin.addListener).to.have.been.calledOnce;
    expect(plugin.schedule).to.have.been.calledOnce;
    expect(notification.active).to.be.false;
  });

  it('should schedule a native notification once permission is granted', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const notification = store.add({ label: 'Saved', description: 'All done.' });

    expect(plugin.schedule).to.have.been.calledOnce;
    expect(scheduled(plugin)).to.include({
      title: 'Saved',
      body: 'All done.'
    });
    expect(notification.active).to.be.false;
    expect(notification.read).to.be.false;
    expect(store.all).to.deep.equal([notification]);

    await settle();

    expect(await notification.closed).to.equal('api');
    expect(notification.active).to.be.false;
  });

  it('should show the notification in the app when scheduling fails', async () => {
    const plugin = fakeCapacitor();
    plugin.schedule.rejects(new Error('Not allowed'));
    isNativeAvailable();
    await settle();

    const notification = store.add({ label: 'Saved' });

    expect(notification.active).to.be.false;

    await settle();

    expect(notification.active).to.be.true;
    expect(store.active).to.deep.equal([notification]);
  });

  it('should keep a notification beyond the limit until it has been scheduled', async () => {
    const plugin = fakeCapacitor();
    plugin.schedule.onFirstCall().rejects(new Error('Not allowed'));
    isNativeAvailable();
    await settle();

    store.limit = 1;
    const first = store.add({ label: 'First' }),
      second = store.add({ label: 'Second' });

    expect(store.all).to.deep.equal([second, first]);

    await settle();

    expect(store.active).to.deep.equal([first]);
    expect(store.all).to.deep.equal([second, first]);

    first.dismiss();
    const third = store.add({ label: 'Third' });

    expect(store.all).to.deep.equal([third]);
  });

  it('should check the permission again when the app becomes visible', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    // Turned off in the system settings while the app was in the background
    plugin.checkPermissions.resolves({ display: 'denied' });
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();

    const notification = store.add({ label: 'Saved' });

    expect(plugin.schedule).not.to.have.been.called;
    expect(notification.active).to.be.true;
  });

  it('should store the link of the action with the native notification', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    store.add({ label: 'Report ready', action: { label: 'View', href: '#report' } });

    expect(scheduled(plugin).extra).to.deep.equal({
      'sl-notification': { href: new URL('#report', document.baseURI).href }
    });
  });

  it('should follow a relative link after the app restarted at another URL', async () => {
    const original = location.href;
    let plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    history.replaceState(null, '', '/assignments/42');

    try {
      store.add({ label: 'Report ready', action: { label: 'View', href: '#report' } });
    } finally {
      history.replaceState(null, '', original);
    }

    const { extra } = scheduled(plugin);

    // The app restarts at another URL
    resetNative();
    plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const click = stub(HTMLAnchorElement.prototype, 'click');

    try {
      const [, onActionPerformed] = plugin.addListener.firstCall.args;
      onActionPerformed({ notification: { extra, id: 42 } });

      expect((click.firstCall.thisValue as HTMLAnchorElement).href).to.equal(
        `${location.origin}/assignments/42#report`
      );
    } finally {
      click.restore();
    }
  });

  it('should show the notification in the app while asking for permission', async () => {
    const plugin = fakeCapacitor({ permission: 'prompt' });
    isNativeAvailable();
    await settle();

    const first = store.add({ label: 'First' });

    expect(plugin.requestPermissions).to.have.been.calledOnce;
    expect(plugin.schedule).not.to.have.been.called;
    expect(first.active).to.be.true;

    await settle();
    const second = store.add({ label: 'Second' });

    expect(plugin.schedule).to.have.been.calledOnce;
    expect(second.active).to.be.false;
  });

  it('should keep the granted permission when the first check answers late', async () => {
    const plugin = fakeCapacitor({ permission: 'prompt' });

    let answerCheck!: () => void;
    plugin.checkPermissions.returns(
      new Promise(resolve => (answerCheck = () => resolve({ display: 'prompt' })))
    );

    isNativeAvailable();

    // The check is still pending, so the first notification asks for permission
    store.add({ label: 'First' });
    await settle();

    answerCheck();
    await settle();

    store.add({ label: 'Second' });

    expect(plugin.requestPermissions).to.have.been.calledOnce;
    expect(plugin.schedule).to.have.been.calledOnce;
  });

  it('should show notifications in the app when permission is denied', async () => {
    const plugin = fakeCapacitor({ permission: 'denied' });
    isNativeAvailable();
    await settle();

    const notification = store.add({ label: 'Saved' });

    expect(plugin.requestPermissions).not.to.have.been.called;
    expect(plugin.schedule).not.to.have.been.called;
    expect(notification.active).to.be.true;
  });

  it('should not use native notifications when the store opts out', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    store.native = false;
    const notification = store.add({ label: 'Saved' });

    expect(plugin.schedule).not.to.have.been.called;
    expect(notification.active).to.be.true;
  });

  it('should run the action and mark it read when the native notification is tapped', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const handler = stub();
    const notification = store.add({ label: 'Note archived', action: { label: 'Undo', handler } });
    const { extra, id } = scheduled(plugin);

    const [, onActionPerformed] = plugin.addListener.firstCall.args;
    onActionPerformed({ notification: { extra, id } });

    expect(handler).to.have.been.calledOnceWith(notification);
    expect(notification.read).to.be.true;

    onActionPerformed({ notification: { extra, id } });

    expect(handler).to.have.been.calledOnce;
  });

  it('should run the handler and mark it read before following the link', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const handler = stub();
    const notification = store.add({
      label: 'Report ready',
      action: { label: 'View', href: '#report', handler }
    });
    const { extra, id } = scheduled(plugin);

    let state: { handled: boolean; read: boolean } | undefined;

    // A client-side router handles the click synchronously
    const onClick = (event: Event): void => {
      event.preventDefault();
      state = { handled: handler.called, read: notification.read };
    };

    document.addEventListener('click', onClick, { once: true });

    const [, onActionPerformed] = plugin.addListener.firstCall.args;
    onActionPerformed({ notification: { extra, id } });

    document.removeEventListener('click', onClick);

    expect(state).to.deep.equal({ handled: true, read: true });
  });

  it('should not run the action once the notification is no longer in the history', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const handler = stub();
    store.add({ label: 'Note archived', action: { label: 'Undo', handler } });
    const { extra, id } = scheduled(plugin);

    store.clear();
    store.add({ label: 'Saved' });

    const [, onActionPerformed] = plugin.addListener.firstCall.args;
    onActionPerformed({ notification: { extra, id } });

    expect(handler).not.to.have.been.called;
  });

  it('should not run the action when tapped right after the notification was removed', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const handler = stub();
    const notification = store.add({ label: 'Note archived', action: { label: 'Undo', handler } });
    const { extra, id } = scheduled(plugin);

    store.remove(notification);

    const [, onActionPerformed] = plugin.addListener.firstCall.args;
    onActionPerformed({ notification: { extra, id } });

    expect(handler).not.to.have.been.called;
    expect(notification.read).to.be.false;
  });

  it('should ignore taps on native notifications scheduled by others', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const click = stub(HTMLAnchorElement.prototype, 'click');
    const handler = stub();

    try {
      store.add({ label: 'Note archived', action: { label: 'Undo', handler } });

      const [, onActionPerformed] = plugin.addListener.firstCall.args;
      const extra = { href: '#theirs' } as object;

      onActionPerformed({ notification: { id: 42, extra } });
      // Others may happen to use the same id
      onActionPerformed({ notification: { id: scheduled(plugin).id, extra } });
      onActionPerformed({ notification: { id: 42 } });

      expect(click).not.to.have.been.called;
      expect(handler).not.to.have.been.called;
    } finally {
      click.restore();
    }
  });

  it('should follow the stored link when the app was restarted', async () => {
    const plugin = fakeCapacitor();
    isNativeAvailable();
    await settle();

    const click = stub(HTMLAnchorElement.prototype, 'click');

    try {
      const [, onActionPerformed] = plugin.addListener.firstCall.args;
      onActionPerformed({
        notification: { id: 42, extra: { 'sl-notification': { href: '#report' } } }
      });

      expect(click).to.have.been.calledOnce;
      expect((click.firstCall.thisValue as HTMLAnchorElement).getAttribute('href')).to.equal(
        '#report'
      );
    } finally {
      click.restore();
    }
  });
});
