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

/** Pretends to run in Capacitor, optionally with the LocalNotifications plugin installed. */
const fakeCapacitor = ({
  native = true,
  permission = 'granted',
  installed = true
}: { native?: boolean; permission?: Permission; installed?: boolean } = {}): FakePlugin => {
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
    registerPlugin: () => plugin as unknown as LocalNotificationsPlugin
  };

  return plugin;
};

/** The notification passed to `schedule()`. */
const scheduled = (plugin: FakePlugin): { body: string; id: number; title: string } =>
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
    const { id } = scheduled(plugin);

    const [, onActionPerformed] = plugin.addListener.firstCall.args;
    onActionPerformed({ notification: { id } });

    expect(handler).to.have.been.calledOnceWith(notification);
    expect(notification.read).to.be.true;
  });
});
