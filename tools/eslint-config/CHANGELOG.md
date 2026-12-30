# @sl-design-system/eslint-config

## 0.6.2

### Patch Changes

- [#3942](https://github.com/sl-design-system/components/pull/3942) [`caf0505`](https://github.com/sl-design-system/components/commit/caf0505733d43e82ac70155a03c14f17d3108493) - Update `eslint-plugin-storybook` to v11 and support Storybook 11 as a peer dependency.

- Updated dependencies [[`6f3f466`](https://github.com/sl-design-system/components/commit/6f3f466cf3c7d4387da8a459cad7a6533c2b6f55)]:
  - @sl-design-system/eslint-plugin-slds@0.2.2

## 0.6.1

### Patch Changes

- Updated dependencies [[`ac75744`](https://github.com/sl-design-system/components/commit/ac75744df5693d272123778b53bba368992dad2c), [`8a24328`](https://github.com/sl-design-system/components/commit/8a2432811c51b1b23cc33caa2aeebf68273f6512), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03)]:
  - @sl-design-system/eslint-plugin-slds@0.2.0

## 0.6.0

### Minor Changes

- [#3251](https://github.com/sl-design-system/components/pull/3251) [`5f39687`](https://github.com/sl-design-system/components/commit/5f3968785eb5919c80287f2822baad971ca3baed) - Remove prettier from the ESLint and Stylelint configs. Running `oxfmt` as a separate formatting step is more performant than including prettier as a plugin in those configs.

  See https://oxc.rs/docs/guide/usage/formatter.html for more information about `oxfmt`.

### Patch Changes

- Updated dependencies [[`79ea631`](https://github.com/sl-design-system/components/commit/79ea631dd5ac73bdaa3639a0a183866cc6670f0d)]:
  - @sl-design-system/eslint-plugin-slds@0.1.1

## 0.5.2

### Patch Changes

- [#3126](https://github.com/sl-design-system/components/pull/3126) [`130ae27`](https://github.com/sl-design-system/components/commit/130ae274bae60bd6291ce2e3b943eb6a2114f9b7) - Bump optional storybook peer dependency from 9 to 10

## 0.5.1

### Patch Changes

- Updated dependencies [[`d3b9d45`](https://github.com/sl-design-system/components/commit/d3b9d4512e33dbf10a2aa28efc94a54b93002285)]:
  - @sl-design-system/eslint-plugin-slds@0.1.0

## 0.5.0

### Minor Changes

- [#2069](https://github.com/sl-design-system/components/pull/2069) [`14885b3`](https://github.com/sl-design-system/components/commit/14885b304781ea925c76b5a2cb509648cb747b7c) - Update dependencies

## 0.4.1

### Patch Changes

- [#2008](https://github.com/sl-design-system/components/pull/2008) [`8629ce1`](https://github.com/sl-design-system/components/commit/8629ce154bc5f138ff40a13b3a247c7c32f595c5) - Fix missing `eslint-plugin-slds` dependency

## 0.4.0

### Minor Changes

- [#1995](https://github.com/sl-design-system/components/pull/1995) [`56a1e74`](https://github.com/sl-design-system/components/commit/56a1e74af0c814f8138301238e65b75f231a6330) - Update dependencies and add new "eslint-plugin-slds" to the rules

## 0.3.0

### Minor Changes

- [#1683](https://github.com/sl-design-system/components/pull/1683) [`de95129`](https://github.com/sl-design-system/components/commit/de951293157d273600e9f5bd97dd25cb21ce6d69) - Update dependencies

### Patch Changes

- [#1693](https://github.com/sl-design-system/components/pull/1693) [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51) - Bump typescript-eslint version to fix false positive

  Updating to the latest version fixes a false positive error that
  was being thrown related to the `RovingTabindexController` having an `any` type.

## 0.2.3

### Patch Changes

- [#1503](https://github.com/sl-design-system/components/pull/1503) [`a2b2949`](https://github.com/sl-design-system/components/commit/a2b2949c147e00fae634493a051277f19d168ed2) - Remove incorrect tsconfig root dir setting

## 0.2.2

### Patch Changes

- [#1501](https://github.com/sl-design-system/components/pull/1501) [`8c93dfa`](https://github.com/sl-design-system/components/commit/8c93dfa700101f7f1712cbb669cd5086f32d7aa7) - Tweak linting config

## 0.2.1

### Patch Changes

- [#1494](https://github.com/sl-design-system/components/pull/1494) [`5f5c990`](https://github.com/sl-design-system/components/commit/5f5c990e109c6f8e5ae27b1298c5e5610431e225) - Disable `lit-a11y/anchor-is-valid` rule for now

## 0.2.0

### Minor Changes

- [#1493](https://github.com/sl-design-system/components/pull/1493) [`f9c048c`](https://github.com/sl-design-system/components/commit/f9c048cc4c53ad52c377f8c27f8b2aed5adcf596) - Update configuration to latest plugins

## 0.1.0

### Minor Changes

- [#1349](https://github.com/sl-design-system/components/pull/1349) [`9fa3694`](https://github.com/sl-design-system/components/commit/9fa369409b87ad66f7be0809ace5cb5a02e79e5c) - Update the linting dependencies. Causes new rules to be applied.

## 0.0.4

### Patch Changes

- [#1185](https://github.com/sl-design-system/components/pull/1185) [`d377313`](https://github.com/sl-design-system/components/commit/d377313f5e5a9c3b3931732a5aa0f598ceabb29d) - Update dependencies

## 0.0.3

### Patch Changes

- [#1059](https://github.com/sl-design-system/components/pull/1059) [`0e3a86d`](https://github.com/sl-design-system/components/commit/0e3a86dff0f29fd56b507c4f2a77e73559f7207c) - Upgrade dependencies

## 0.0.2

### Patch Changes

- [#1026](https://github.com/sl-design-system/components/pull/1026) [`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b) - Bump dependencies

## 0.0.1

### Patch Changes

- [#995](https://github.com/sl-design-system/components/pull/995) [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5) - New packages containing the ESLint config
