---
title: Grid code
description: Configure grid data sources and Angular cell renderers.
layout: categories/getting-started.njk
tags: code
APIdescription: Display structured data with sortable columns, custom cell renderers and a data source.
eleventyNavigation:
  parent: Grid
  key: GridCode
---

<section>

## Choose a data source

Use `items` for a simple array, or `dataSource` for a data source that owns sorting, grouping, filtering or selection. Do not bind both. Give rows stable ids so replacing data does not unnecessarily change their identity. Use a regular table when the content does not need the grid's interaction or data-source behavior.

The grid package is still versioned below 1.0. Check the installed version's manifest and [Storybook examples](https://storybook.sanomalearning.design/) when upgrading. The [upgrade guide](/categories/support/upgrading/) explains how to compare installed APIs with current documentation.

</section>

<section>

## Angular and Lit renderers

Install `@sl-design-system/angular`, `@sl-design-system/grid`, `@sl-design-system/data-source`, `@sl-design-system/button` and `lit`, and follow [Angular setup](/categories/support/angular/).

Angular creates the grid and column definitions. Cell renderers return Lit templates, so Angular bindings such as `(click)` and Angular pipes do not run inside those templates. Use Lit's `@click` syntax and register the component classes needed by each renderer through `scopedElements`.

{% raw %}
```ts
import { Component, effect, input, output, signal } from '@angular/core';
import { GridComponent, GridColumnComponent, GridSortColumnComponent } from '@sl-design-system/angular/grid';
import { Button } from '@sl-design-system/button';
import { ArrayListDataSource } from '@sl-design-system/data-source';
import { html } from 'lit';

interface Resource {
  id: string;
  name: string;
  subject: string;
}

@Component({
  selector: 'app-resource-grid',
  imports: [GridComponent, GridColumnComponent, GridSortColumnComponent],
  template: `
    @if (rows().length) {
      <sl-grid [dataSource]="dataSource">
        <sl-grid-sort-column
          header="Name" path="name" direction="asc" [sorter]="sortByName"
        ></sl-grid-sort-column>
        <sl-grid-column
          header="Actions" [grow]="0" [renderer]="actionsRenderer"
          [scopedElements]="actionElements"
        ></sl-grid-column>
      </sl-grid>
    } @else {
      <p>No resources match the current filters.</p>
    }
    <span role="status">{{ selected() ? 'Opened ' + selected() : '' }}</span>
  `
})
export class ResourceGridComponent {
  readonly rows = input<Resource[]>([
    { id: 'algebra', name: 'Algebra workbook', subject: 'Mathematics' },
    { id: 'geometry', name: 'Geometry exercises', subject: 'Mathematics' }
  ]);
  readonly opened = output<Resource>();
  readonly selected = signal('');
  readonly dataSource = new ArrayListDataSource<Resource>([], {
    getId: row => row.id,
    groupBy: 'subject',
    groupLabelPath: 'subject'
  });
  readonly actionElements = { 'sl-button': Button };
  readonly sortByName = (a: Resource, b: Resource): number =>
    a.name.localeCompare(b.name, undefined, { numeric: true });
  readonly actionsRenderer = (row: Resource) => html`
    <sl-button
      fill="ghost" aria-label=${`Open ${row.name}`}
      @click=${() => this.openResource(row)}>
      Open
    </sl-button>
  `;

  constructor() {
    effect(() => {
      this.dataSource.setData(this.rows());
      this.dataSource.update();
    });
  }

  private openResource(row: Resource): void {
    this.selected.set(row.name);
    this.opened.emit(row);
  }
}
```
{% endraw %}

`setData()` replaces the source data; `update()` updates its view. Include every application dependency that affects cell rendering in the update path. For example, when a language or signed-download parameter changes without replacing the rows, update the data-source view as well so cells use the new value. The grid's Lit renderer is separate from Angular's template change detection.

For loading, failure and empty results, render a message or retry action outside the grid before displaying its rows. Distinguish an empty dataset from a filter with no matches when users can act on that difference.

</section>

<section>

## Actions and tooltips in cells

A cell action needs an accessible name that includes row context, such as “Open Algebra workbook”. Use a link for navigation and a button for an operation. Validate externally supplied URLs before passing them to a link renderer.

For a tooltip in a renderer, either use the supported button `tooltip` property or give the action an id and render a sibling `sl-tooltip` with a matching `for`. Keep both in the same root. If using separate tooltips, generate ids unique to each grid instance and row; a URL or label is not a suitable id because it may repeat or contain whitespace. Add every rendered SLDS class to the column's `scopedElements` map.

The old pattern `aria-describedby="tooltip-id"` plus `<sl-tooltip id="tooltip-id">` does not connect a v3 tooltip's triggers. See [tooltip migration](/categories/components/tooltip/code/#migrating-from-older-versions). For disabled actions, explain why the action is unavailable in text or with a focusable trigger using the component's supported disabled semantics.

</section>

<section>

## Styling and keyboard behavior

Use public CSS parts and documented tokens to style cells. For example, a column's `parts` value can identify its cells for a grid `::part(...)` rule. Renderers may expose their own parts when needed; avoid selectors that depend on the grid's private shadow structure.

Keep row actions reachable through the grid's keyboard model, and verify focus after filtering or removing the currently active row. For selection, use the selection APIs appropriate to the installed grid version and test both keyboard and pointer interaction. See the [Angular browser testing guide](/categories/support/angular-testing/#browser-smoke-tests).

</section>

{% include "../component-table.njk" %}
