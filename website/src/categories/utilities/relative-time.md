---
title: Relative time
description: A utility component that shows how long ago, or how far in the future, a date is, using the browser's Intl.RelativeTimeFormat API.
layout: "categories/getting-started.njk"
eleventyNavigation:
  parent: Utilities
  key: Relative time
---

<section>

## Overview

`sl-relative-time` shows a date relative to now: "3 minutes ago", "yesterday at 10:00", "in 2 weeks". It uses the native [`Intl.RelativeTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat) API, so the text follows the language of the page. Use it for timestamps that are easier to read relative to now, such as when a message was sent or a notification arrived.

With `sync`, the text keeps itself up to date as time passes.

<div class="ds-example">

<sl-relative-time id="relative-time-overview" sync></sl-relative-time>

<script type="module">
  document.getElementById('relative-time-overview').date = Date.now() - 5 * 60 * 1000;
</script>

</div>

<div class="ds-code">

```html
<sl-relative-time date="2026-11-25T10:00:00" sync></sl-relative-time>
```

</div>

</section>

<section>

<ds-install-info package="relative-time"></ds-install-info>

</section>

<section>

## Usage

### Date

Set `date` to the date to show. It accepts a `Date` object, an ISO string or a timestamp. When `date` is invalid, nothing is shown.

<div class="ds-code">

```html
<sl-relative-time date="2026-11-25T10:00:00"></sl-relative-time>
```

</div>

<div class="ds-code">

```js
const el = document.querySelector('sl-relative-time');
el.date = new Date();
```

</div>

The text is rendered in a `<time>` element, with the full date in its `datetime` attribute.

### Units

The component picks the unit from how far away the date is: minutes, hours, days, weeks, months or years.

- Days follow the calendar, not elapsed time. At 23:00, 01:00 the same day is "22 hours ago", and 23:00 the day before is "yesterday".
- For "yesterday" and "tomorrow", the time is added, unless it is midnight: "yesterday at 10:00".

### Numeric

By default (`numeric="auto"`), words such as "yesterday" and "tomorrow" are used when possible. With `numeric="always"`, the text is always a number: "1 day ago" and "in 1 day".

<div class="ds-code">

```html
<sl-relative-time numeric="always"></sl-relative-time>
```

</div>

### Format

Use `format` to set the length of the text.

<div class="ds-table-wrapper">

| Format | Example output |
|--------|---------------|
| `long` | in 3 months |
| `short` | in 3 mo. |
| `narrow` | in 3mo |

{.ds-table}

</div>

### Locale

The component uses `LocaleMixin`, which picks up the locale from the nearest `lang` attribute in the DOM, so the text matches the language of the page. You can also set it with the `locale` property:

<div class="ds-code">

```html
<sl-relative-time locale="nl"></sl-relative-time>
```

</div>

### Sync

With `sync`, the text is updated as time passes: every second while it shows minutes, every minute while it shows hours, and every hour while it shows days. The updates are aligned to the clock, so all synced elements on the page change at the same time.

<div class="ds-code">

```html
<sl-relative-time sync></sl-relative-time>
```

</div>

### Tooltip

With `tooltip`, the precise date and time is shown in a tooltip, in the same locale as the text: "25 November 2026 at 10:00". The text can then be focused, so keyboard users can see the tooltip too, and screen readers announce the precise date as its description.

<div class="ds-code">

```html
<sl-relative-time date="2026-11-25T10:00:00" tooltip></sl-relative-time>
```

</div>

</section>

<section>

## API

### Properties

<div class="ds-table-wrapper">

| Property | Attribute | Type | Description |
|----------|-----------|------|-------------|
| `date` | `date` | `Date \| string \| number \| null \| undefined` | The date to show the relative time of. Accepts a `Date` object, an ISO string or a timestamp. Defaults to now. |
| `format` | `format` | `'long' \| 'short' \| 'narrow'` | The length of the text. Defaults to `long`. |
| `numeric` | `numeric` | `'auto' \| 'always'` | With `auto`, words like "yesterday" are used when possible; with `always` it is "1 day ago". Defaults to `auto`. |
| `sync` | `sync` | `boolean` | Keeps the text up to date as time passes. |
| `tooltip` | `tooltip` | `boolean` | Shows the precise date and time in a tooltip, and makes the text focusable. |
| `locale` | `locale` | `string` | The BCP 47 locale tag to use. Inherits from the nearest `lang` attribute by default. |

{.ds-table .ds-table-align-top}

</div>

</section>
