---
title: Tabs
description: Organizes content into panels, showing one panel at a time.
tagName: sl-tab-group
layout: component
eleventyNavigation:
  key: Tabs
  parent: Navigation
---

`<sl-tab-group>` organises related content into tabs, letting the user switch between views within the
same context.

```html {.example .show-source}
<sl-tab-group>
  <sl-tab selected>First tab</sl-tab>
  <sl-tab>Second tab</sl-tab>

  <sl-tab-panel>Contents of the first tab</sl-tab-panel>
  <sl-tab-panel>Contents of the second tab</sl-tab-panel>
</sl-tab-group>
```

## Usage

Use tabs to:

- split content into separate sections or categories, so users see less at once and navigate the
  content more efficiently;
- organise forms, settings or dashboards within the same view, so users don't have to navigate away
  from their task.

Don't use tabs:

- when users need to compare information in different groups; switching back and forth adds effort.
  Show the content side by side instead;
- to hide critical information that users could overlook;
- inside other tabs. Nested tabs confuse users; consider an [accordion](/components/layout/accordion)
  instead.

Each `<sl-tab>` is paired, in order, with an `<sl-tab-panel>` that holds its content. Mark the initial
tab with `selected`, and disable a tab with `disabled`. The tab group emits an `sl-tab-change` event
with the index of the selected tab.

Keep tab labels short and in plain language, usually one or two words; a longer label may mean the
choices are too complex for tabs. Use sentence case and avoid all caps, which is harder to read. Labels
don't wrap: when the tabs don't fit, the tab list scrolls and a "Show all" button opens a menu with all
tabs.

### Anatomy

<doc-component-anatomy>
  <sl-tab-group style="inline-size: 400px;">
    <sl-tab selected>
      <sl-icon slot="icon" name="far-rocket"></sl-icon>
      Overview
      <span slot="subtitle">Project summary</span>
    </sl-tab>
    <sl-tab>
      <sl-icon slot="icon" name="far-list"></sl-icon>
      Tasks
      <sl-badge color="red" emphasis="bold" slot="badge">8</sl-badge>
    </sl-tab>
  </sl-tab-group>
  <doc-component-anatomy-item selector="sl-icon[slot=icon]" heading="Icon" optional>
    A visual cue that supports the label of the tab.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tab[selected]" heading="Selected tab">
    The tab whose content is currently shown; its label tells users what they will find there.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=subtitle]" heading="Subtitle" optional>
    Clarifies the content the user will find in the tab panel.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-badge" heading="Badge" optional>
    Tells users there is new content, or something in the panel to review.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".indicator" heading="Selection indicator">
    Marks the selected tab and moves when another tab is selected.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(tablist)" heading="Tab list">
    Holds the tabs in a row; the tabs scroll when they don't all fit.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

```html {.example .show-source}
<sl-tab-group>
  <sl-tab selected>First tab</sl-tab>
  <sl-tab>Second tab</sl-tab>
  <sl-tab disabled>Disabled tab</sl-tab>

  <sl-tab-panel>Contents of the first tab</sl-tab-panel>
  <sl-tab-panel>Contents of the second tab</sl-tab-panel>
  <sl-tab-panel>Contents of the third tab</sl-tab-panel>
</sl-tab-group>
```

### Icons, subtitles and badges

A tab can include an icon (`icon` slot), a `subtitle` slot and a `badge` slot for richer labels.

```html {.example .show-source}
<sl-tab-group>
  <sl-tab selected>
    <sl-icon slot="icon" name="far-rocket"></sl-icon>
    Overview
    <span slot="subtitle">Project summary</span>
  </sl-tab>
  <sl-tab>
    <sl-icon slot="icon" name="far-list"></sl-icon>
    Tasks
    <span slot="subtitle">Things to do</span>
    <sl-badge color="red" emphasis="bold" slot="badge">8</sl-badge>
  </sl-tab>

  <sl-tab-panel>Overview content</sl-tab-panel>
  <sl-tab-panel>Tasks content</sl-tab-panel>
</sl-tab-group>
```

### Icon only

A tab can show just an icon. Give the icon a `label`, so the tab still has an accessible name (see
[Accessibility](#accessibility)).

```html {.example .show-source}
<sl-tab-group>
  <sl-tab selected>
    <sl-icon label="List" name="far-list" slot="icon"></sl-icon>
  </sl-tab>
  <sl-tab>
    <sl-icon label="Table" name="far-table-cells" slot="icon"></sl-icon>
  </sl-tab>

  <sl-tab-panel>Shown as a list</sl-tab-panel>
  <sl-tab-panel>Shown as a table</sl-tab-panel>
</sl-tab-group>
```

### Vertical

Horizontal tabs sit side by side above the content and make the best use of space. Add the `vertical`
attribute to stack the tabs in a column beside the panels, which works well for long lists of
categories, or when the content is taller than it is wide.

```html {.example .show-source}
<sl-tab-group vertical>
  <sl-tab selected>First tab</sl-tab>
  <sl-tab>Second tab</sl-tab>

  <sl-tab-panel>Contents of the first tab</sl-tab-panel>
  <sl-tab-panel>Contents of the second tab</sl-tab-panel>
</sl-tab-group>
```

### Activation

By default a tab is activated manually (focus a tab, then press Enter or Space). Set
`activation="auto"` to activate a tab as soon as it receives focus.

```html {.example .show-source}
<sl-tab-group activation="auto">
  <sl-tab selected>First tab</sl-tab>
  <sl-tab>Second tab</sl-tab>
  <sl-tab>Third tab</sl-tab>

  <sl-tab-panel>Contents of the first tab</sl-tab-panel>
  <sl-tab-panel>Contents of the second tab</sl-tab-panel>
  <sl-tab-panel>Contents of the third tab</sl-tab-panel>
</sl-tab-group>
```

### Alignment

Use the `align-tabs` attribute to align the tabs within the tab list: `start` (default), `center`,
`end`, or `stretch` to fill the width.

```html {.example .show-source}
<sl-tab-group align-tabs="stretch">
  <sl-tab selected>First tab</sl-tab>
  <sl-tab>Second tab</sl-tab>

  <sl-tab-panel>Contents of the first tab</sl-tab-panel>
  <sl-tab-panel>Contents of the second tab</sl-tab-panel>
</sl-tab-group>
```

### Overflow

When there are more tabs than fit, the tab list scrolls and a "Show all" button opens a menu with all
tabs.

```html {.example .show-source}
<sl-tab-group style="max-inline-size: 400px;">
  <sl-tab selected>Monday</sl-tab>
  <sl-tab>Tuesday</sl-tab>
  <sl-tab>Wednesday</sl-tab>
  <sl-tab>Thursday</sl-tab>
  <sl-tab>Friday</sl-tab>
  <sl-tab>Saturday</sl-tab>
  <sl-tab>Sunday</sl-tab>
</sl-tab-group>
```

### Links

Give each tab an `href` to use the tabs for navigation, for example with a router. The tabs then are
real links, so users can open them in a new browser tab. Leave out the panels and render the content
for the current URL yourself.

```html {.example .show-source}
<sl-tab-group>
  <sl-tab href="javascript:void(0)" selected>Overview</sl-tab>
  <sl-tab href="javascript:void(0)">Members</sl-tab>
  <sl-tab href="javascript:void(0)">Settings</sl-tab>
</sl-tab-group>
```

### Without panels

You can leave out the panels and listen for the `sl-tab-change` event instead, for example to load
the content of a tab only when it is selected.

```html {.example .show-source}
<sl-tab-group id="tabs-lazy">
  <sl-tab selected>Grades</sl-tab>
  <sl-tab>Attendance</sl-tab>
  <p>Selected tab: <strong>0</strong></p>
</sl-tab-group>

<script type="module">
  const tabGroup = document.querySelector('#tabs-lazy');

  tabGroup.addEventListener('sl-tab-change', ({ detail }) => {
    tabGroup.querySelector('strong').textContent = detail;
  });
</script>
```

## Accessibility

The tab group follows the tabs pattern: the tabs are in a `tablist`, each tab has the `tab` role and
`aria-selected`, and each panel has the `tabpanel` role and is labelled by its tab. Panels of tabs that
are not selected are hidden from screen readers. Only the selected tab is in the tab order; the arrow
keys move between the tabs. The "Show all" button for overflowing tabs has an accessible name.

What you have to do:

- Put a visible heading before the tab group that says what the tabs are about. The tab list is
  inside the tab group's shadow DOM, and `aria-label` or `aria-labelledby` on `<sl-tab-group>` is
  not passed on to it, so the tab list can't be given an accessible name yet.
- Give an icon-only tab an accessible name by setting `label` on the icon. An `aria-label` on
  `<sl-icon>` is removed, because the icon hides itself from screen readers when it has no `label`.

  ```html
  <sl-tab>
    <sl-icon label="Table" name="far-table-cells" slot="icon"></sl-icon>
  </sl-tab>
  ```

- Keep manual activation (the default) when selecting a tab loads content or takes time, so keyboard
  users can move past tabs without loading each one. Use `activation="auto"` only when switching is
  instant.

### Keyboard interactions

| Key                   | Action                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------- |
| `Tab`                 | Moves focus into the tab list, to the selected tab, and from there to the content.            |
| Arrow keys            | Move focus to the next or previous tab. Disabled tabs are skipped.                            |
| `Home` / `End`        | Moves focus to the first or last tab.                                                         |
| `Enter` / `Space`     | Selects the focused tab, or opens the overflow menu.                                          |
