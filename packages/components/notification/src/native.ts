import { type Notification } from './notification-store.js';

/**
 * Native local notifications for apps that run in Capacitor. Nothing here imports Capacitor: the
 * native runtime puts `Capacitor` on the window, and plugins are reached through it. So the
 * `@capacitor/local-notifications` plugin is not a dependency of this package; it is only used when
 * the app runs natively and has the plugin installed.
 */

/**
 * Data stored with the native notification. The key tells our notifications apart from others the
 * app schedules with the same plugin; the link makes a tap work after the app restarted.
 */
interface NativeExtra {
  'sl-notification'?: { href?: string };
}

type PermissionState = 'granted' | 'denied' | 'prompt' | 'prompt-with-rationale';

interface PermissionStatus {
  display: PermissionState;
}

/** The part of the `LocalNotifications` plugin used here. */
export interface LocalNotificationsPlugin {
  addListener(
    eventName: 'localNotificationActionPerformed',
    listener: (event: { notification: { extra?: NativeExtra; id: number } }) => void
  ): Promise<{ remove(): Promise<void> }>;
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  schedule(options: {
    notifications: Array<{ body: string; extra?: NativeExtra; id: number; title: string }>;
  }): Promise<object>;
}

/**
 * The part of the `Capacitor` global used here. The native runtime provides everything but
 * `registerPlugin`, which is only there once `@capacitor/core` has been loaded.
 */
interface CapacitorGlobal {
  Plugins?: Record<string, unknown>;
  isNativePlatform(): boolean;
  isPluginAvailable(name: string): boolean;
  registerPlugin?<T>(name: string): T;
}

const PLUGIN = 'LocalNotifications';

let plugin: LocalNotificationsPlugin | null | undefined;

/** The permission to show notifications, once known. */
let permission: PermissionState | undefined;

/** Whether the permission has been asked for in this session. */
let requested = false;

/** Counts permission checks and requests; only the result of the latest one is kept. */
let permissionUpdates = 0;

/** Native ids are 32-bit integers; start somewhere random so ids differ between app launches. */
let nextId = Math.floor(Math.random() * 1_000_000_000);

/** The notifications shown natively, by native id, so a tap can be traced back. */
const shown = new Map<number, Notification>();

const getCapacitor = (): CapacitorGlobal | undefined =>
  (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;

/** Clicks a link, so client-side routers handle it like the action in the app. */
const navigate = (href: string): void => {
  const link = document.createElement('a');
  link.href = href;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
};

/** Whether the notification is still in the history of its store. */
const isStored = (notification: Notification): boolean => !!notification.store.get(notification.id);

/**
 * Does what using the notification in the app would do: run its action, and mark it read. When the
 * notification is gone, because it was removed or the app restarted, only the link stored with the
 * native one is followed. Native notifications scheduled by others are ignored.
 */
const activate = (id: number, extra?: NativeExtra): void => {
  const data = extra?.['sl-notification'];

  if (!data) {
    return;
  }

  const notification = shown.get(id);
  shown.delete(id);

  if (!notification || !isStored(notification)) {
    if (data.href) {
      navigate(data.href);
    }

    return;
  }

  const { action } = notification;

  action?.handler?.(notification);
  notification.markRead();

  // Navigate last, like in the app, so a client-side router sees the updated state
  if (action?.href) {
    navigate(action.href);
  }
};

/**
 * Updates the permission with the result of a check or request. A result that arrives after a newer
 * check or request has started is stale and ignored, so a slow check can't undo a grant.
 */
const updatePermission = (result: Promise<PermissionStatus> | undefined): void => {
  const update = ++permissionUpdates;

  void result?.then(({ display }) => {
    if (update === permissionUpdates) {
      permission = display;
    }
  });
};

/** Checks the permission again; the user may have changed it in the system settings. */
const refreshPermission = (): void => updatePermission(plugin?.checkPermissions());

/** Forgets notifications that are no longer in the history of their store. */
const prune = (): void => {
  shown.forEach((notification, id) => {
    if (!isStored(notification)) {
      shown.delete(id);
    }
  });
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

  // This may run before `@capacitor/core` has been loaded; use the plugin of the native bridge then
  const localNotifications =
    capacitor.registerPlugin?.<LocalNotificationsPlugin>(PLUGIN) ??
    (capacitor.Plugins?.[PLUGIN] as LocalNotificationsPlugin | undefined);

  if (!localNotifications) {
    return null;
  }

  plugin = localNotifications;

  refreshPermission();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      refreshPermission();
    }
  });

  void plugin.addListener('localNotificationActionPerformed', ({ notification }) =>
    activate(notification.id, notification.extra)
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
 * (yet), so the notification is shown in the app instead. Once the native notification has been
 * scheduled, the notification is dismissed; if that fails, it is shown in the app after all.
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
      updatePermission(localNotifications.requestPermissions());
    }

    return false;
  }

  prune();

  // Store the link as an absolute URL, so a tap still leads there after the app restarted elsewhere
  const href =
      notification.action?.href && new URL(notification.action.href, document.baseURI).href,
    id = nextId++ % 2_147_483_647;

  shown.set(id, notification);

  void localNotifications
    .schedule({
      notifications: [
        {
          id,
          title: notification.label,
          body: notification.description ?? '',
          extra: { 'sl-notification': href ? { href } : {} }
        }
      ]
    })
    .then(
      () => notification.dismiss('api'),
      () => {
        shown.delete(id);
        notification.native = false;
      }
    );

  return true;
};

/** @internal Forgets the plugin and the permission; for tests. */
export const resetNative = (): void => {
  plugin = permission = undefined;
  requested = false;
  shown.clear();
};

// Listen for taps on native notifications from the start, so a tap that launched the app is handled
if (getCapacitor()?.isNativePlatform()) {
  getPlugin();
}
