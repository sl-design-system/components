---
'@sl-design-system/sl-ecosystem': patch
'@sl-design-system/bingel-dc': patch
'@sl-design-system/bingel-int': patch
'@sl-design-system/clickedu': patch
'@sl-design-system/editorial-suite': patch
'@sl-design-system/itslearning': patch
'@sl-design-system/kampus': patch
'@sl-design-system/magister': patch
'@sl-design-system/max': patch
'@sl-design-system/my-digital-book': patch
'@sl-design-system/neon': patch
'@sl-design-system/sanoma-learning': patch
'@sl-design-system/sanoma-pro': patch
'@sl-design-system/sanoma-utbildning': patch
'@sl-design-system/teas': patch
'@sl-design-system/tig': patch
---

Changed the internal naming of the default user group from `superuser` to `poweruser` this should not impact your theme usage, unless you use very specific tokens, deeper in our token-structure

Added `.label-bold` to `typography.css` and changed to font-weight of the `.label` class to regular. This change only affects this typography style, not any labels used in components.
