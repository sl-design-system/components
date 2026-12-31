---
'@sl-design-system/icon': patch
---

Add support for usergroups and density by updating to new sizing tokens. Also the value for the sizing in `cap` units[Note 1] changed so that for the default font and zoom level the icons have the default size set in the tokens.

Note 1: For browsers that support it `inline-size` is set to `max(0.85cap, var(--sl-icon-size))` causing the icon to become bigger when the font-size increases, for example due to a user setting or by using `ctrl/cmd` + `+` in Firefox (text-only zoom). The icon will be as big as the highest of either `0.85cap` or `--sl-icon-size`
