---
'@sl-design-system/tool-bar': patch
---

Fix a couple of cases where `<sl-tool-bar>` did not move items into the overflow menu:

- After moving the tool bar in the DOM, it stopped responding to changes in its own width
- When one of the items was not displayed, for example due to `display: none`

Also declare the missing dependency on `@sl-design-system/shared`.
