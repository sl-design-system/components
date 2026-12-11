# Scripts

Each folder holds the scripts for one task, with its own `package.json` for the dependencies it needs.

| Folder                     | What it does                                                              |
| -------------------------- | ------------------------------------------------------------------------- |
| `build-icons`              | Generates each theme's `icons.ts` from Font Awesome and the exported SVGs |
| `build-locales`            | Post-processes the locale modules that `lit-localize build` generates     |
| `build-packages`           | Compiles package TypeScript sources with esbuild                          |
| `cem`                      | Generates `custom-elements.json` and holds the analyzer plugins           |
| `check-packages`           | Verifies the package exports and theme types after building               |
| `connect-figma-components` | Figma Code Connect mappings                                               |
| `extract-story-templates`  | Extracts the Angular Storybook templates from the stories                 |
| `figma-export`             | Exports icons from Figma as SVG files                                     |
| `publish-canary`           | Publishes canary releases                                                 |
| `themes`                   | Imports the tokens from Tokens Studio and builds the theme packages       |
| `website-a11y`             | Runs the website accessibility tests on the changed pages                 |
