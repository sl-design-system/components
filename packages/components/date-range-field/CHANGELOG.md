# @sl-design-system/date-range-field

## 0.2.0

### Minor Changes

- [#3917](https://github.com/sl-design-system/components/pull/3917) [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0) - Add new `<sl-date-range-field>` component for entering a start and end date, by typing them or by choosing a range in a calendar.

  ```html
  <sl-form-field label="Booking dates">
    <sl-date-range-field
      name="dates"
      value="2026-03-14/2026-03-20"
    ></sl-date-range-field>
  </sl-form-field>
  ```

  - The value is a `[start, end]` pair of dates; the `value` attribute and the submitted form value use the `YYYY-MM-DD/YYYY-MM-DD` format. Emits `sl-change` when the completed range changes
  - Both dates can be typed or changed with the arrow keys. You can paste a complete date in either editor. Dates entered in reverse order are put in chronological order when focus leaves the field
  - The picker shows a range calendar with two months, or one when there is not enough space; set `number-of-months="1"` to always show one month
  - Supports `min`, `max`, `disabled-dates`, `indicatorDates`, `month`, `first-day-of-week` and `show-week-numbers` for the calendar, and `start-placeholder` and `end-placeholder` for the dates
  - Supports `shape` (`rect`, `pill`) and `size` (`md`, `lg`)
  - Use `readonly` to let users browse the calendar without changing the range, and `select-only` to only allow choosing the dates in the calendar
  - Like the date field, it supports `require-confirmation`, slotted action controls with `hide-picker` and a custom calendar in the `calendar` slot
  - Validates that the range is complete, within `min` and `max` and does not start or end on a disabled date; works with `required` and `<sl-form-field>`
  - While the picker is open, it keeps keyboard focus inside the modal dialog. `Escape` first cancels an unfinished range and then closes the picker
  - After a range is committed, focus returns to the start date and `ariaNotify()` announces the range

### Patch Changes

- Updated dependencies [[`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`b7d664e`](https://github.com/sl-design-system/components/commit/b7d664e41d2bf9ff2c2dcc415007694572609296), [`a026637`](https://github.com/sl-design-system/components/commit/a026637100213990b1f321b9503767c4a1cfc3a2), [`16f49f6`](https://github.com/sl-design-system/components/commit/16f49f6888bdc988b3a29748a3c82549dd8dfb58), [`6ee071f`](https://github.com/sl-design-system/components/commit/6ee071f6281d91feead6ebbf06d992367897a376), [`cc49ebe`](https://github.com/sl-design-system/components/commit/cc49ebeb2edc4c3ec5389428369ed020c38906a6), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`c253b6a`](https://github.com/sl-design-system/components/commit/c253b6a19117c1a81c7abe7fb7dc19cfed4ece76), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/calendar@0.3.0
  - @sl-design-system/date-field@0.5.0
  - @sl-design-system/form@1.8.0
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/button@2.3.3
  - @sl-design-system/text-field@1.7.3
  - @sl-design-system/icon@1.4.7
