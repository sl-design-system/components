---
'@sl-design-system/dialog': patch
---

Only set `overflow: hidden` on the page in Safari; other browsers now keep the page from scrolling with CSS, so its scrollbar no longer disappears while a dialog is open. In Safari, closing a dialog no longer lets the page scroll while another dialog or a drawer is still open
