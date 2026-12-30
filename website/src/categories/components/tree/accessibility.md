---
title: Tree accessibility
tags: accessibility
eleventyNavigation:
  parent: Tree
  key: TreeAccessibility
---
<section>

## Keyboard interactions

<div class="ds-table-wrapper">

| Command       | Description                                                                                                                                                      |
|---------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Tab           | Moves focus into the tree (to the first selected node, or the first visible node) or to the next focusable element when leaving the tree. Inline action controls inside a node are tabbable. |
| Shift + Tab   | Moves focus to the previous focusable element (can move focus out of the tree).                                                                                  |
| Arrow Down    | Moves focus to the next visible node.                                                                                                                            |
| Arrow Up      | Moves focus to the previous visible node.                                                                                                                        |
| Arrow Right   | On a collapsed, expandable node: expands it and keeps focus. On an expanded node: moves focus to its first child, once its children have loaded.                 |
| Arrow Left    | On an expanded node: collapses it and keeps focus. On a leaf node (the nodes which don't have any child nodes are called leaf nodes): moves focus to its parent. |
| Home          | Moves focus to the first visible node.                                                                                                                           |
| End           | Moves focus to the last visible node.                                                                                                                            |
| Enter / Space | Selects or toggles selection of the focused node.                                                                                                                |

{.ds-table .ds-table-align-top}

</div>

</section>

<section>

## WAI-ARIA

{{ 'aria-attributes' | recurringText }}

### Tree

<div class="ds-table-wrapper">

|Attribute|Value| Description                                                                 |
|-|-|-----------------------------------------------------------------------------|
|`aria-label`|string| Accessible name for the `sl-tree`.                                          |
|`aria-labelledby`|string| References (via id) a visible element that labels the tree (e.g. a heading).|

{.ds-table .ds-table-align-top}

</div>

</section>

<section>

## Loading children

When a node loads its children lazily, the tree shows a "Loading" row or skeleton rows until they arrive. These rows can't be focused and are hidden from assistive technology; the arrow keys, Home and End skip them. Focus stays on the node it was on when the children arrive.

The tree announces the loading state instead: when it starts ("Fruits items are being loaded") and when it finishes ("Fruits item loading finished"). Nodes that start or finish loading at the same time share one announcement ("Fruits and Vegetables items are being loaded").

The announcements use [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify). Browsers without `ariaNotify()` support don't announce them; load the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.

</section>
