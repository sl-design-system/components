import { type Notification } from './notification-store.js';

/**
 * Native local notifications for apps that run in Capacitor. Nothing here imports Capacitor: the
 * native runtime puts `Capacitor` on the window, and plugins are reached through it. So the
 * `@capacitor/local-notifications` plugin is not a dependency of this package; it is only used when
 * the app runs natively and has the plugin installed.
 */

type PermissionState = 'granted' | 'denied' | 'prompt' | 'prompt-with-rationale';

interface PermissionStatus {
  display: PermissionState;
}

/** The part of the `LocalNotifications` plugin used here. */
export interface LocalNotificationsPlugin {
  addListener(
    eventName: 'localNotificationActionPerformed',
    listener: (event: { notification: { id: number } }) => void
  ): Promise<{ remove(): Promise<void> }>;
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  schedule(options: {
    notifications: Array<{ body: string; id: number; title: string }>;
  }): Promise<object>;
}

/** The part of the `Capacitor` global used here. */
interface CapacitorGlobal {
  isNativePlatform(): boolean;
  isPluginAvailable(name: string): boolean;
  registerPlugin<T>(name: string): T;
}

const PLUGIN = 'LocalNotifications';

let plugin: LocalNotificationsPlugin | null | undefined;

/** The permission to show notifications, once known. */
let permission: PermissionState | undefined;

/** Whether the permission has been asked for in this session. */
let requested = false;

/** Native ids are 32-bit integers; start somewhere random so ids differ between app launches. */
let nextId = Math.floor(Math.random() * 1_000_000_000);

/** The notifications shown natively, by native id, so a tap can be traced back. */
const shown = new Map<number, Notification>();

const getCapacitor = (): CapacitorGlobal | undefined =>
  (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;

/** Does what using the notification in the app would do: run its action, and mark it read. */
const activate = (notification?: Notification): void => {
  if (!notification) {
    return;
  }

  const { action } = notification;

  if (action?.href) {
    // Click a link, so client-side routers handle it like the action in the app
    const link = document.createElement('a');
    link.href = action.href;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
  }

  action?.handler?.(notification);
  notification.markRead();
};

/** Returns the plugin when running natively with the plugin installed; `null` otherwise. */
const getPlugin = (): LocalNotificationsPlugin | null => {
  if (plugin !== undefined) {
    return plugin;
  }

  const capacitor = getCapacitor();

  if (!capacitor?.isNativePlatform() || !capacitor.isPluginAvailable(PLUGIN)) {
    return (plugin = null);
  }

  plugin = capacitor.registerPlugin<LocalNotificationsPlugin>(PLUGIN);

  void plugin.checkPermissions().then(({ display }) => (permission ??= display));
  void plugin.addListener('localNotificationActionPerformed', ({ notification }) =>
    activate(shown.get(notification.id))
  );

  return plugin;
};

/**
 * Whether native notifications can be used: the app runs in Capacitor on a device, with the
 * `LocalNotifications` plugin installed.
 */
export const isNativeAvailable = (): boolean => !!getPlugin();

/**
 * Shows the notification as a native local notification. Returns `false` when that isn't possible
 * (yet), so the notification is shown in the app instead.
 *
 * The first notification asks for permission and is shown in the app meanwhile, so it isn't lost
 * when the user declines. Once permission is granted, notifications are shown natively.
 */
export const showNative = (notification: Notification): boolean => {
  const localNotifications = getPlugin();

  if (!localNotifications) {
    return false;
  } else if (permission !== 'granted') {
    if (!requested && permission !== 'denied') {
      requested = true;
      void localNotifications.requestPermissions().then(({ display }) => (permission = display));
    }

    return false;
  }

  const id = nextId++ % 2_147_483_647;
  shown.set(id, notification);

  void localNotifications
    .schedule({
      notifications: [{ id, title: notification.label, body: notification.description ?? '' }]
    })
    .catch(() => shown.delete(id));

  return true;
};

/** @internal Forgets the plugin and the permission; for tests. */
export const resetNative = (): void => {
  plugin = permission = undefined;
  requested = false;
  shown.clear();
};
