---
title: Menu code
tags: code
APIdescription: {
  sl-menu: "Component has a range of properties to define the experience in different use cases.",
  sl-menu-button: "Component has a range of properties to define the experience in different use cases.",
  sl-menu-item: "Component has a range of properties to define the experience in different use cases.",
  sl-menu-item-group: "Component has a range of properties to define the experience in different use cases."
}
eleventyNavigation:
  parent: Menu
  key: MenuCode
---

<section>

<div class="ds-example">

<sl-menu-button position="bottom-end">
  <span slot="button">More settings</span>
  <sl-menu-item-group selects="single">
    <sl-menu-item selectable selected shortcut="$mod+Digit1">List</sl-menu-item>
    <sl-menu-item selectable shortcut="$mod+Digit2">Cards</sl-menu-item>
  </sl-menu-item-group>
  <hr />
  <sl-menu-item>
    Sort by
    <sl-menu selects="single" slot="submenu">
      <sl-menu-item selectable selected>Newest</sl-menu-item>
      <sl-menu-item selectable>Oldest</sl-menu-item>
      <sl-menu-item selectable>Name</sl-menu-item>
    </sl-menu>
  </sl-menu-item>
  <hr />
  <sl-menu-item aria-disabled="true">Edit</sl-menu-item>
  <sl-menu-item>Remove</sl-menu-item>
</sl-menu-button>

</div>

<div class="ds-code">

  ```html
    <sl-menu-button position="bottom-end">
      <span slot="button">More settings</span>
      <sl-menu-item-group selects="single">
        <sl-menu-item selectable selected shortcut="$mod+Digit1">List</sl-menu-item>
        <sl-menu-item selectable shortcut="$mod+Digit2">Cards</sl-menu-item>
      </sl-menu-item-group>
      <hr />
      <sl-menu-item>
        Sort by
        <sl-menu selects="single" slot="submenu">
          <sl-menu-item selectable selected>Newest</sl-menu-item>
          <sl-menu-item selectable>Oldest</sl-menu-item>
          <sl-menu-item selectable>Name</sl-menu-item>
        </sl-menu>
      </sl-menu-item>
      <hr />
      <sl-menu-item aria-disabled="true">Edit</sl-menu-item>
      <sl-menu-item>Remove</sl-menu-item>
    </sl-menu-button>
  ```

</div>

</section>

<section>

## Positioning

The menu uses [CSS Anchor Positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning) to stay attached to its trigger. When you use `sl-menu-button`, the trigger and menu are linked automatically. The menu also flips to another side and becomes scrollable when there is not enough space in the viewport.

For SVG triggers and browsers without implicit CSS anchor support, the menu falls back to JavaScript positioning automatically.

</section>

<ds-install-info link-in-navigation package="menu"></ds-install-info>
<section>

## Angular navigation and tooltips

Import `MenuButtonComponent`, `MenuItemComponent` and `MenuComponent` from `@sl-design-system/angular/menu`, plus `RouterLink` and `RouterLinkActive` from Angular Router. Use a slot named `button` for the trigger content. This example assumes the application has configured routes for the projects and archive pages.

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '@sl-design-system/angular/icon';
import { MenuButtonComponent, MenuComponent, MenuItemComponent } from '@sl-design-system/angular/menu';

@Component({
  selector: 'app-project-menu',
  imports: [RouterLink, RouterLinkActive, IconComponent, MenuButtonComponent, MenuComponent, MenuItemComponent],
  template: `
    <sl-menu-button tooltip="Project actions">
      <sl-icon slot="button" name="face-smile"></sl-icon>
      <sl-menu-item routerLink="/projects" routerLinkActive="active" (click)="closeMenus($event)">
        Projects
      </sl-menu-item>
      <sl-menu-item>
        Archive
        <sl-menu slot="submenu">
          <sl-menu-item routerLink="/archive" routerLinkActive="active" (click)="closeMenus($event)">
            Archived projects
          </sl-menu-item>
        </sl-menu>
      </sl-menu-item>
    </sl-menu-button>
  `
})
export class ProjectMenuComponent {
  closeMenus(event: Event): void {
    event.stopPropagation();
    // Also covers versions where a submenu stops the click reaching the menu button.
    for (const target of event.composedPath()) {
      if (target instanceof HTMLElement && target.matches('sl-menu:popover-open')) {
        target.hidePopover();
      }
    }
  }
}
```

Use router state for the active page and selection state for selectable choices; the two describe different things. Do not add a second click handler that navigates when `routerLink` already owns navigation. Give icon-only menu triggers an accessible name, through the supported `tooltip` property or a forwarded ARIA label.

The current menu button exposes `sl-toggle` as `(slToggle)` in Angular. Older versions, including `0.2.8`, do not offer the same API. Check the installed manifest before relying on it. If an external tooltip is used with an older menu, suppress it while the menu is open so it does not cover the menu items. Prefer the menu button's own tooltip when upgrading to a version that supplies it.

The current menu button omits its default chevron for a single `sl-icon` in the `button` slot. Use that supported composition for an icon-only trigger. Do not copy an application's `adoptedStyleSheets` patch against a private icon name; it can break when the shadow implementation changes.

</section>

{% include "../component-table.njk" %}
