# @sl-design-system/relative-time

## 0.1.0

### Minor Changes

- [#3988](https://github.com/sl-design-system/components/pull/3988) [`1d84281`](https://github.com/sl-design-system/components/commit/1d8428123b86c44273c6672e101b42f574c7ea06) - Add new `<sl-relative-time>` component, which shows how long ago (or how far in the future) a date is, using `Intl.RelativeTimeFormat`: "3 minutes ago", "yesterday at 10:00", "in 2 weeks". With `sync` it keeps itself up to date, and with `tooltip` it shows the precise date in a tooltip.

  ```html
  <sl-relative-time date="2026-11-25T10:00:00" sync tooltip></sl-relative-time>
  ```

### Patch Changes

- Updated dependencies [[`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/tooltip@3.0.3
