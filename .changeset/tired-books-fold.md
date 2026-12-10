---
'@sl-design-system/notification': minor
---

Show notifications as native local notifications in Capacitor apps. When the app runs on a device with the `@capacitor/local-notifications` plugin installed, notifications are shown natively once the user allows it, and stay in the history as unread. The plugin is not a dependency: it is reached through the `Capacitor` global, so nothing changes elsewhere. Set `native` to `false` on a store to opt out.
