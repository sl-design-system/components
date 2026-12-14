---
'@sl-design-system/dialog': patch
---

Keep the dialog header visible when the on-screen keyboard opens on iOS. The dialog now stays within the visible part of the page and below the top safe area. Its height never exceeds the space between its top and bottom insets, so a bottom inset set for the keyboard (for example `sl-dialog::part(dialog) { inset-block-end: <keyboard height> }` in a native app) also makes it shorter. The body then scrolls beneath the header.
