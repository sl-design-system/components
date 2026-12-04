---
'@sl-design-system/eslint-plugin-slds': patch
---

Support ESLint 10, `eslint-plugin-lit-a11y` 5 and running the plugin in oxlint

- Use `context.sourceCode` instead of the deprecated `context.getSourceCode()`, which ESLint 10 and oxlint no longer provide.
- Allow ESLint 10 and `eslint-plugin-lit-a11y` 5 as peer dependencies.
