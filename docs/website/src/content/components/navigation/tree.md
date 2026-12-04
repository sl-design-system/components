---
title: Tree
description: Shows a hierarchical list whose items can be expanded and collapsed.
layout: component
eleventyNavigation:
  key: Tree
  parent: Navigation
---

`<sl-tree>` shows hierarchical data, such as a file system or the modules and lessons of a course, as
a list of nodes that users can expand, collapse and select.

```html {.example .show-source}
<sl-tree id="tree-basic" aria-label="Locations" style="inline-size: 280px;"></sl-tree>

<script type="module">
  import { FlatTreeDataSource } from '@sl-design-system/tree';

  const data = [
    { id: 0, level: 0, name: 'Location A', expandable: true },
    { id: 1, level: 1, name: 'Upper school', expandable: true },
    { id: 2, level: 2, name: 'HAVO', expandable: false },
    { id: 3, level: 2, name: 'VWO', expandable: false },
    { id: 4, level: 0, name: 'Location B', expandable: false }
  ];

  document.getElementById('tree-basic').dataSource = new FlatTreeDataSource(data, {
    getId: item => item.id,
    getLabel: item => item.name,
    getLevel: item => item.level,
    isExpandable: item => item.expandable,
    isExpanded: item => ['Location A', 'Upper school'].includes(item.name)
  });
</script>
```

## Usage

Use a tree to show and navigate data with nested relationships, such as a syllabus with modules as
parent nodes and lessons as child nodes. Users expand only the parts they need, so they can explore
deep structures without being overwhelmed. Don't use a tree:

- as the main navigation of your application;
- to show and hide content on a page; use an [accordion](/components/layout/accordion) or a
  collapsible [panel](/components/layout/panel) instead.

The tree is virtualized, so it stays fast with very large data sets. Because of that, nodes are not
slotted markup: the data comes from a **data source**. Use `FlatTreeDataSource` when your data is a
flat array with a level on each item, or `NestedTreeDataSource` when your data is already nested with
children. Both are imported from `@sl-design-system/tree`.

Set the `dataSource` property to a configured data source. You don't need to change the shape of your
data; the configuration tells the tree how to read each item:

`getId`, `getLabel`
: Return the id and the label of the item.

`getLevel` (flat) or `getChildren` (nested)
: Return the level of the item, or its children.

`isExpandable`, `isExpanded`, `isSelected`
: Return whether the item can be expanded, and whether it starts out expanded or selected.

`getIcon`, `isDisabled`, `isSelectable`, `getAriaDescription`
: Optional: an icon for the item, whether it is disabled or can be selected, and an extra description
for screen readers.

To expand, collapse or select nodes from code, use the methods of the data source, such as `expand`,
`collapse`, `expandAll`, `collapseAll`, `select` and `deselect`; the current selection is in its
`selection` property. The tree emits an `sl-select` event with the node when the user selects one.

### Anatomy

<doc-component-anatomy>
  <sl-tree
    style="inline-size: 280px;"
    data-items='[
      { "id": 0, "level": 0, "label": "Location A", "expandable": true, "expanded": true },
      { "id": 1, "level": 1, "label": "Upper school", "expandable": true, "expanded": true },
      { "id": 2, "level": 2, "label": "HAVO", "selected": true },
      { "id": 3, "level": 2, "label": "VWO" },
      { "id": 4, "level": 0, "label": "Location B", "expandable": true }
    ]'></sl-tree>
  <doc-component-anatomy-item selector=".expander" heading="Toggle" optional>
    Expands or collapses the children of a parent node.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tree-node sl-icon" heading="Icon" optional>
    Shows what kind of item the node is, and whether a folder is open.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tree-node span" heading="Label">
    The name of the item.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tree-node[expanded]" heading="Parent node">
    A node with children, which users expand or collapse with the chevron in front of it.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tree-node[aria-selected='true']" heading="Selected node">
    Highlights the node the user has chosen.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tree-node:last-child" heading="Collapsed node">
    A node whose children are hidden until the user expands it.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Nested data

If your data already has a nested shape, use `NestedTreeDataSource` and tell it how to read each
node's children.

```html {.example .show-source}
<sl-tree id="tree-nested" aria-label="Curriculum" style="inline-size: 280px;"></sl-tree>

<script type="module">
  import { NestedTreeDataSource } from '@sl-design-system/tree';

  const data = [
    {
      id: 'math',
      name: 'Mathematics',
      children: [
        { id: 'algebra', name: 'Algebra' },
        { id: 'geometry', name: 'Geometry' }
      ]
    },
    {
      id: 'science',
      name: 'Science',
      children: [
        { id: 'biology', name: 'Biology' },
        { id: 'chemistry', name: 'Chemistry' }
      ]
    }
  ];

  document.getElementById('tree-nested').dataSource = new NestedTreeDataSource(data, {
    getChildren: item => item.children,
    getId: item => item.id,
    getLabel: item => item.name,
    isExpandable: item => !!item.children,
    isExpanded: item => item.id === 'math'
  });
</script>
```

### Multiple selection

Set `multiple: true` in the options of the data source to let users select several nodes. Each node
then gets a checkbox, and selecting a parent selects all of its children. Use `isSelectable` to limit
which nodes can be selected.

```html {.example .show-source}
<sl-tree id="tree-multiple" aria-label="Lessons" style="inline-size: 320px;"></sl-tree>

<script type="module">
  import { FlatTreeDataSource } from '@sl-design-system/tree';

  const data = [
    { id: 0, level: 0, name: 'Mathematics', expandable: true },
    { id: 1, level: 1, name: 'Linear equations', expandable: false },
    { id: 2, level: 1, name: 'Quadratic equations', expandable: false },
    { id: 3, level: 0, name: 'Science', expandable: true },
    { id: 4, level: 1, name: 'Atoms', expandable: false },
    { id: 5, level: 1, name: 'Reactions', expandable: false }
  ];

  document.getElementById('tree-multiple').dataSource = new FlatTreeDataSource(data, {
    getId: item => item.id,
    getLabel: item => item.name,
    getLevel: item => item.level,
    isExpandable: item => item.expandable,
    isExpanded: () => true,
    isSelected: item => [1, 2].includes(item.id),
    multiple: true
  });
</script>
```

### Icons

Use `getIcon` in the data source to show an icon in front of each label. It also gets whether the node
is expanded, so a folder can look open.

```html {.example .show-source}
<sl-tree id="tree-icons" aria-label="Files" style="inline-size: 280px;"></sl-tree>

<script type="module">
  import { FlatTreeDataSource } from '@sl-design-system/tree';

  const data = [
    { id: 0, level: 0, name: 'Mathematics', expandable: true },
    { id: 1, level: 1, name: 'Linear equations.md', expandable: false },
    { id: 2, level: 1, name: 'Quadratic equations.md', expandable: false },
    { id: 3, level: 0, name: 'Science', expandable: true }
  ];

  document.getElementById('tree-icons').dataSource = new FlatTreeDataSource(data, {
    getIcon: (item, expanded) => (item.expandable ? (expanded ? 'far-folder-open' : 'far-folder') : 'far-file-lines'),
    getId: item => item.id,
    getLabel: item => item.name,
    getLevel: item => item.level,
    isExpandable: item => item.expandable,
    isExpanded: item => item.id === 0
  });
</script>
```

### Hide guides

The lines in front of the nodes show how they relate to their parent. Add the `hide-guides` attribute
to hide them.

```html {.example .show-source}
<sl-tree id="tree-hide-guides" aria-label="Locations" hide-guides style="inline-size: 280px;"></sl-tree>

<script type="module">
  import { FlatTreeDataSource } from '@sl-design-system/tree';

  const data = [
    { id: 0, level: 0, name: 'Location A', expandable: true },
    { id: 1, level: 1, name: 'Upper school', expandable: true },
    { id: 2, level: 2, name: 'HAVO', expandable: false },
    { id: 3, level: 2, name: 'VWO', expandable: false }
  ];

  document.getElementById('tree-hide-guides').dataSource = new FlatTreeDataSource(data, {
    getId: item => item.id,
    getLabel: item => item.name,
    getLevel: item => item.level,
    isExpandable: item => item.expandable,
    isExpanded: () => true
  });
</script>
```

### Custom rendering

Because the tree is virtualized, you can't customise nodes with slotted markup. Set the `renderer`
property to a function that returns a Lit template for a node instead, for example to add a badge or
buttons. Put buttons in the `actions` slot and anything else after the label in the `aside` slot.
Return `undefined` to use the default rendering for a node.

Register the custom elements you use in the renderer with the `scopedElements` property of the tree.
Some, such as `<sl-icon>`, are already included.

```html
<sl-tree id="tree-renderer" aria-label="Lessons" style="inline-size: 320px;"></sl-tree>

<script type="module">
  import { html } from 'lit';
  import { Button } from '@sl-design-system/button';
  import { FlatTreeDataSource } from '@sl-design-system/tree';

  const data = [
    { id: 0, level: 0, name: 'Mathematics', expandable: true },
    { id: 1, level: 1, name: 'Linear equations', expandable: false },
    { id: 2, level: 1, name: 'Quadratic equations', expandable: false }
  ];

  const tree = document.getElementById('tree-renderer');

  tree.scopedElements = { 'sl-button': Button };
  tree.dataSource = new FlatTreeDataSource(data, {
    getId: item => item.id,
    getLabel: item => item.name,
    getLevel: item => item.level,
    isExpandable: item => item.expandable,
    isExpanded: () => true
  });
  tree.renderer = node => {
    // Use the default rendering for parent nodes
    if (node.expandable) {
      return undefined;
    }

    // Don't select the node when a button is clicked
    const onClick = event => event.stopPropagation();

    return html`
      <span>${node.label}</span>
      <sl-button @click=${onClick} aria-label="Edit" slot="actions">
        <sl-icon name="far-pen"></sl-icon>
      </sl-button>
      <sl-button @click=${onClick} aria-label="Remove" slot="actions">
        <sl-icon name="far-trash"></sl-icon>
      </sl-button>
    `;
  };
</script>
```

### Lazy loading

To load children only when a node is expanded, give the data source a `loadChildren` function that
returns a promise. Return `undefined` from `getChildren` for nodes whose children are not loaded yet.
Use `getChildrenCount` when you know the number of children, so the tree can show skeletons while they
load.

```js
import { NestedTreeDataSource } from '@sl-design-system/tree';

const dataSource = new NestedTreeDataSource(rootItems, {
  loadChildren: node => fetch(`/api/folders/${node.id}`).then(response => response.json()),
  getChildren: () => undefined,
  getId: item => item.id,
  getLabel: item => item.name,
  isExpandable: item => item.hasChildren
});
```

## Accessibility

The tree has the `treegrid` role, and each node is a row with its level, its position among its
siblings, and whether it is expanded and selected. With `multiple: true` the tree is marked as
multi-selectable, and disabled nodes are marked as disabled. Only one node is in the tab order at a
time; the arrow keys move between the nodes. While children load, the node shows "Loading".

What you have to do:

- Give the tree an accessible name with `aria-label`. The tree moves `aria-label`, `aria-labelledby`
  and `aria-describedby` into its shadow DOM, where an id reference to an element outside the tree,
  such as a heading, doesn't resolve; so use `aria-label` instead of `aria-labelledby`.
- A node is named after the label from `getLabel`, not after what a custom `renderer` shows. When a
  renderer adds information that matters, such as a badge with a status, add it to the description
  with `getAriaDescription`.
- Give buttons in the `actions` slot of a custom renderer an `aria-label` when they show only an
  icon.

### Keyboard interactions

| Key               | Action                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab`             | Moves focus into the tree, to the selected node or the first node, and out of it again. Buttons inside a node are reachable with `Tab` too. |
| `Arrow Down`      | Moves focus to the next visible node.                                                                                                       |
| `Arrow Up`        | Moves focus to the previous visible node.                                                                                                   |
| `Arrow Right`     | Expands a collapsed node; on an expanded node, moves focus to its first child.                                                              |
| `Arrow Left`      | Collapses an expanded node; on a collapsed or leaf node, moves focus to its parent.                                                         |
| `Home` / `End`    | Moves focus to the first or last visible node.                                                                                              |
| `Enter` / `Space` | Selects or deselects the focused node.                                                                                                      |
| `*`               | Expands all sibling nodes of the focused node.                                                                                              |
