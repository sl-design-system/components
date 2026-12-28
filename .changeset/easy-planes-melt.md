---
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
'@sl-design-system/sl-ecosystem': patch
'@sl-design-system/teas': patch
'@sl-design-system/tig': patch
---

Removed the dialog body animation from `global.css`: the `sl-dialog-enter` and `sl-dialog-leave` keyframes, the `--sl-dialog-scale` and `--sl-dialog-translate` properties, the `<html>` background and the `transform-origin` on `<body>` that were only there for the animation.
