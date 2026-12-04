---
title: Virtual list
description: Renders long lists efficiently by only drawing the visible items.
layout: component
eleventyNavigation:
  key: Virtual list
  parent: Utilities
---

```html
<sl-virtual-list id="list" style="block-size: 400px; overflow: auto;"></sl-virtual-list>

<script type="module">
  import { html, render } from 'lit';

  const list = document.getElementById('list');

  list.items = Array.from({ length: 10000 }, (_, i) => ({
    id: i,
    name: `Item ${i}`,
    description: `This is item number ${i}`
  }));

  list.renderItem = item => html`
    <div part="item-content">
      <p part="item-name">${item.name}</p>
      <p part="item-description">${item.description}</p>
    </div>
    <span part="item-id">#${item.id}</span>
  `;
</script>
```

## Usage

`<sl-virtual-list>` efficiently renders very large lists by only rendering the items that are
currently visible (plus a small overscan buffer). This keeps the DOM small and scrolling smooth,
even with tens of thousands of items.

You provide the data through the `items` property and a `renderItem` function that returns the
markup for a single item.

Because `items` and `renderItem` are properties (not attributes), the virtual list is configured
from JavaScript.

## Options

estimateSize
: The estimated size (in pixels) of a single item. A good estimate improves the accuracy of the
  scrollbar before items are measured.

gap
: The gap, in pixels, between items.

overscan
: The number of extra items to render outside the visible area, which makes fast scrolling smoother.

## Scrolling programmatically

Use the `scrollToIndex` method to jump to a specific item.

```js
document.querySelector('sl-virtual-list').scrollToIndex(5000, { align: 'start' });
```

## Styling

Items are exposed through the `item` CSS part (and any parts you add in `renderItem`), so you can
style them from the outside.

```css
sl-virtual-list::part(item) {
  align-items: center;
  border-block-end: 1px solid var(--sl-color-border-plain);
  display: flex;
  gap: var(--sl-size-100);
  padding: var(--sl-size-150);
}
```

## Accessibility

The virtual list adds no roles or ARIA and does not manage focus: it renders what `renderItem`
returns inside plain wrappers. Only the visible items exist in the page, which has consequences:

- Screen readers in browse mode, and the browser's find in page, only see the rendered items, and
  cannot tell how long the list is. To give the list structure, set `role="list"` on
  `<sl-virtual-list>` and, in `renderItem`, `role="listitem"` with `aria-posinset` (index + 1) and
  `aria-setsize` (the number of items) on each item.
- An item that scrolls out of view is removed, so focus on that item is lost. Keep focusable
  content inside items simple, and don't rely on focus staying in an item while the user scrolls.
- For a list of options to choose from, use [listbox](/components/utilities/listbox) instead; it
  virtualizes large lists and sets the right roles for you.

## API

`<sl-virtual-list>` is configured through the `items`, `renderItem`, `estimateSize`, `gap` and
`overscan` properties. See the
[source on GitHub](https://github.com/sl-design-system/components/tree/main/packages/components/virtual-list)
for the full API.
