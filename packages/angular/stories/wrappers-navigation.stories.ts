import { Component } from '@angular/core';
import {
  faArrowUpRightFromSquare,
  faBell,
  faFileLines,
  faFolder,
  faFolderOpen,
  faGrid2,
  faMagnifyingGlass
} from '@fortawesome/pro-regular-svg-icons';
import { AvatarComponent } from '@sl-design-system/angular/avatar';
import { BreadcrumbsComponent } from '@sl-design-system/angular/breadcrumbs';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { IconComponent } from '@sl-design-system/angular/icon';
import { LinkComponent } from '@sl-design-system/angular/link';
import { OptionComponent } from '@sl-design-system/angular/listbox';
import { MenuButtonComponent, MenuItemComponent } from '@sl-design-system/angular/menu';
import { SelectComponent } from '@sl-design-system/angular/select';
import { TabComponent, TabGroupComponent, TabPanelComponent } from '@sl-design-system/angular/tabs';
import { TopBarComponent } from '@sl-design-system/angular/top-bar';
import { TreeComponent } from '@sl-design-system/angular/tree';
import { Icon as SlIcon } from '@sl-design-system/icon';
import { FlatTreeDataSource } from '@sl-design-system/tree';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';

SlIcon.register(
  faArrowUpRightFromSquare,
  faBell,
  faFileLines,
  faFolder,
  faFolderOpen,
  faGrid2,
  faMagnifyingGlass
);

type Item = { id: number; expandable: boolean; level: number; name: string };

@Component({
  selector: 'sla-tree-example',
  template: '<sl-tree [dataSource]="dataSource" aria-label="Subjects structure"></sl-tree>'
})
export class TreeExampleComponent {
  dataSource: FlatTreeDataSource<Item>;

  constructor() {
    const flatData: Item[] = [
      { id: 0, expandable: true, level: 0, name: 'Mathematics' },
      { id: 1, expandable: true, level: 1, name: 'Algebra' },
      { id: 2, expandable: false, level: 2, name: 'Lesson 1 - Linear equations.md' },
      { id: 3, expandable: false, level: 2, name: 'Lesson 2 - Quadratic equations.md' },
      { id: 4, expandable: true, level: 1, name: 'Geometry' },
      { id: 5, expandable: false, level: 2, name: 'Lesson 1 - Triangles.md' },
      { id: 6, expandable: false, level: 2, name: 'Lesson 2 - Circles.md' },
      { id: 21, expandable: false, level: 1, name: 'Lesson 20 - Statistics and probability.md' },
      { id: 7, expandable: true, level: 0, name: 'Science' },
      { id: 8, expandable: true, level: 1, name: 'Physics' },
      { id: 9, expandable: false, level: 2, name: 'Lesson 1 - Motion.md' },
      { id: 10, expandable: false, level: 2, name: 'Lesson 2 - Forces.md' },
      { id: 11, expandable: true, level: 1, name: 'Chemistry' },
      { id: 12, expandable: false, level: 2, name: 'Lesson 1 - Atoms.md' },
      { id: 13, expandable: false, level: 2, name: 'Lesson 2 - Reactions.md' },
      { id: 14, expandable: true, level: 0, name: 'History' },
      { id: 15, expandable: true, level: 1, name: 'Ancient Civilizations' },
      { id: 16, expandable: false, level: 2, name: 'Egypt.md' },
      { id: 17, expandable: false, level: 2, name: 'Rome.md' },
      { id: 18, expandable: true, level: 1, name: 'Modern History' },
      { id: 19, expandable: false, level: 2, name: 'World War I.md' },
      { id: 20, expandable: false, level: 2, name: 'World War II.md' }
    ];

    this.dataSource = new FlatTreeDataSource<Item>(flatData, {
      getIcon: ({ name }: Item, expanded: boolean) =>
        name.includes('.') ? 'far-file-lines' : `far-folder${expanded ? '-open' : ''}`,
      getId: (item: Item) => item.id,
      getLabel: ({ name }: Item) => name,
      getLevel: ({ level }: Item) => level,
      isExpandable: ({ expandable }: Item) => expandable,
      isExpanded: ({ name }: Item) => ['tree', 'src'].includes(name),
      multiple: true
    });
  }
}

@Component({
  selector: 'sla-link-example',
  standalone: true,
  imports: [LinkComponent],
  template: `
    <div style="display: grid; gap: 1rem; justify-items: start;">
      <sl-link>
        <a href="/dashboard">Internal link button</a>
      </sl-link>

      <sl-link>
        <a href="/reports" target="_blank">Internal link button (new tab)</a>
      </sl-link>

      <sl-link>
        <a href="https://sanomalearning.com">External link button</a>
      </sl-link>
    </div>
  `
})
export class LinkExampleComponent {}

export default {
  title: 'Wrappers/Navigation',
  decorators: [
    moduleMetadata({
      imports: [
        AvatarComponent,
        BreadcrumbsComponent,
        ButtonComponent,
        IconComponent,
        LinkComponent,
        MenuButtonComponent,
        MenuItemComponent,
        OptionComponent,
        SelectComponent,
        TabComponent,
        TabGroupComponent,
        TabPanelComponent,
        TopBarComponent,
        LinkExampleComponent,
        TreeComponent,
        TreeExampleComponent
      ]
    })
  ]
} as Meta;

export const Breadcrumbs: StoryObj = {
  render: () => ({
    description:
      'Breadcrumbs provide a navigation scheme that reveals the user’s location in a website or web application.',
    template: `
      <sl-breadcrumbs>
        <a href="javascript:void(0)">Lorem</a>
        <a href="javascript:void(0)">Ipsum</a>
        <a href="javascript:void(0)">Dolar</a>
      </sl-breadcrumbs>
    `
  })
};

export const Tabs: StoryObj = {
  render: () => ({
    description:
      'If you want to use routing and lazy-loaded components as the tab contents, there is an example called <em>Routing</em> in the root of the Angular stories.',
    template: `
      <sl-tab-group>
        <sl-tab>First tab</sl-tab>
        <sl-tab>Second tab</sl-tab>
        <sl-tab disabled>Disabled</sl-tab>
        <sl-tab-panel>Contents tab 1</sl-tab-panel>
        <sl-tab-panel>Contents tab 2</sl-tab-panel>
        <sl-tab-panel>Contents tab 3</sl-tab-panel>
      </sl-tab-group>
    `
  })
};

export const TopBar: StoryObj = {
  render: () => ({
    description:
      'The top bar contains identity, navigation and utilities slots. Resize the example to replace the navigation links with a menu and hide the school selector when the desktop content no longer fits.',
    props: { activePage: 'Classes', lastAction: '', navigationLabel: 'Product navigation' },
    template: `
      <style>
        .top-bar-example {
          inline-size: 100%;
        }

        .top-bar-example .identity {
          align-items: center;
          background: var(--sl-color-background-primary-bold);
          block-size: 36px;
          border-radius: var(--sl-size-borderRadius-sm);
          color: var(--sl-color-foreground-primary-onBold);
          display: inline-flex;
          font-weight: bold;
          inline-size: 36px;
          justify-content: center;
          text-decoration: none;
        }

        .top-bar-example .navigation-link {
          align-items: center;
          color: var(--sl-color-foreground-plain);
          display: inline-flex;
          font-family: var(--sl-text-new-heading-sm-fontFamily);
          font-size: var(--sl-text-new-heading-sm-fontSize);
          line-height: var(--sl-text-new-heading-sm-lineHeight);
          min-block-size: 44px;
          padding-inline: var(--sl-space-new-lg);
          position: relative;
          text-decoration: none;
          white-space: nowrap;
        }

        .top-bar-example .navigation-link[aria-current='page'] {
          color: var(--sl-color-foreground-primary-bold);
        }

        .top-bar-example .navigation-link[aria-current='page']::after {
          background: currentColor;
          block-size: var(--sl-size-borderWidth-bold);
          border-start-start-radius: var(--sl-size-borderRadius-sm);
          border-start-end-radius: var(--sl-size-borderRadius-sm);
          content: '';
          inset-block-end: 0;
          inset-inline: var(--sl-space-new-lg);
          position: absolute;
        }

        .top-bar-example .compact-navigation {
          display: none;
        }

        .top-bar-example sl-top-bar:state(compact) .compact-navigation {
          display: inline-flex;
        }

        .top-bar-example sl-top-bar:state(compact) .navigation-link {
          display: none;
        }

        .top-bar-example .utilities {
          align-items: center;
          display: inline-flex;
          gap: var(--sl-space-new-md);
        }

        .top-bar-example .school-selector {
          margin-inline-end: var(--sl-space-new-md);
          max-inline-size: 240px;
        }

        .top-bar-example .profile {
          margin-inline-start: var(--sl-space-new-md);
        }

        .top-bar-example sl-top-bar:state(compact) .school-selector,
        .top-bar-example sl-top-bar:state(compact) .profile sl-icon {
          display: none;
        }

        .top-bar-example sl-top-bar:state(compact) .profile {
          margin-inline-start: 0;
        }
      </style>
      <div class="top-bar-example">
        <sl-top-bar [navigationLabel]="navigationLabel">
          <a class="identity" href="#home" slot="identity" aria-label="Product home"
             (click)="$event.preventDefault(); lastAction = 'Home selected'">S</a>
          <a class="navigation-link" href="#classes" slot="navigation"
             [attr.aria-current]="activePage === 'Classes' ? 'page' : null"
             (click)="$event.preventDefault(); activePage = 'Classes'; lastAction = 'Classes selected'">Classes</a>
          <a class="navigation-link" href="#materials" slot="navigation"
             [attr.aria-current]="activePage === 'Materials' ? 'page' : null"
             (click)="$event.preventDefault(); activePage = 'Materials'; lastAction = 'Materials selected'">Materials</a>
          <sl-menu-button class="compact-navigation" slot="navigation" aria-label="Open navigation" fill="ghost" shape="pill">
            <sl-icon name="far-grid-2" slot="button"></sl-icon>
            <sl-menu-item (click)="activePage = 'Classes'; lastAction = 'Classes selected'">Classes</sl-menu-item>
            <sl-menu-item (click)="activePage = 'Materials'; lastAction = 'Materials selected'">Materials</sl-menu-item>
          </sl-menu-button>
          <div class="utilities" slot="utilities">
            <sl-select class="school-selector" aria-label="Select school" fill="ghost" shape="pill"
                       value="northgate" (slChange)="lastAction = 'School selected'">
              <sl-option value="northgate">
                <sl-avatar display-name="Northgate Secondary" display-initials="NS" shape="square" size="sm"></sl-avatar>
              </sl-option>
              <sl-option value="riverside">
                <sl-avatar display-name="Riverside Institute" shape="square" size="sm"></sl-avatar>
              </sl-option>
            </sl-select>
            <sl-button aria-label="Search" fill="ghost" shape="pill"
                       (click)="lastAction = 'Search selected'">
              <sl-icon name="far-magnifying-glass"></sl-icon>
            </sl-button>
            <sl-button aria-label="Notifications" fill="ghost" shape="pill"
                       (click)="lastAction = 'Notifications selected'">
              <sl-icon name="far-bell"></sl-icon>
            </sl-button>
            <sl-button class="profile" aria-label="Account menu, Jules Vaughan" shape="pill"
                       (click)="lastAction = 'Profile selected'">
              <sl-avatar displayName="Jules Vaughan" [imageOnly]="true" size="sm"></sl-avatar>
              <sl-icon name="angle-down"></sl-icon>
            </sl-button>
          </div>
        </sl-top-bar>
        <p aria-live="polite">{{ lastAction }}</p>
      </div>
    `
  })
};

export const Tree: StoryObj = {
  render: () => ({
    description: `The TreeComponent provides a flexible way to render hierarchical data structures in Angular applications.
      It supports features such as node expansion/collapse, custom icons, and multi-selection.

      The example below demonstrates usage with a FlatTreeDataSource, which manages the tree state and provides methods for customizing node appearance and behavior. To implement, use &lt;sl-tree&gt; with a configured dataSource and provide item accessors for id, label, level, and expansion logic.`,
    template: '<sla-tree-example></sla-tree-example>'
  })
};

export const Link: StoryObj = {
  render: () => ({
    description:
      'A standalone link is visually styled as a button while keeping native anchor behavior. External links always open in a new tab and show an external-link indicator icon.',
    template: '<sla-link-example></sla-link-example>'
  })
};
