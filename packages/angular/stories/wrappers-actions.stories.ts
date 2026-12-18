import { AvatarComponent } from '@sl-design-system/angular/avatar';
import { AvatarMenuComponent } from '@sl-design-system/angular/avatar-menu';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { ButtonBarComponent } from '@sl-design-system/angular/button-bar';
import {
  MenuButtonComponent,
  MenuComponent,
  MenuItemComponent,
  MenuItemGroupComponent
} from '@sl-design-system/angular/menu';
import {
  SegmentedControlComponent,
  SegmentedControlItemComponent
} from '@sl-design-system/angular/segmented-control';
import { ToggleButtonComponent } from '@sl-design-system/angular/toggle-button';
import { ToggleGroupComponent } from '@sl-design-system/angular/toggle-group';
import { ToolBarComponent } from '@sl-design-system/angular/tool-bar';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';

export default {
  title: 'Wrappers/Actions',
  decorators: [
    moduleMetadata({
      imports: [
        AvatarComponent,
        AvatarMenuComponent,
        ButtonBarComponent,
        ButtonComponent,
        MenuComponent,
        MenuButtonComponent,
        MenuItemComponent,
        MenuItemGroupComponent,
        SegmentedControlComponent,
        SegmentedControlItemComponent,
        ToggleButtonComponent,
        ToggleGroupComponent,
        ToolBarComponent
      ]
    })
  ]
} as Meta;

export const AvatarMenu: StoryObj = {
  render: () => ({
    description: 'An avatar menu combines an account identity with configurable actions.',
    props: { name: 'Name Surname' },
    template: `
      <sl-avatar-menu>
        <sl-avatar slot="avatar" [displayName]="name" href="#profile">name&#64;school.com</sl-avatar>
        <sl-menu-item href="#settings">Settings</sl-menu-item>
        <sl-menu-item>
          Language
          <sl-menu slot="submenu">
            <sl-menu-item>English</sl-menu-item>
            <sl-menu-item>Dutch</sl-menu-item>
          </sl-menu>
        </sl-menu-item>
        <hr />
        <sl-menu-item>Log out</sl-menu-item>
      </sl-avatar-menu>
    `
  })
};

export const Button: StoryObj = {
  render: () => ({
    description: 'You can bind actions to buttons using the (click) event.',
    props: {
      action: () => console.log('Button clicked')
    },
    template: '<sl-button (click)="action()">Button</sl-button>'
  })
};

export const ButtonBar: StoryObj = {
  render: () => ({
    description: 'A button bar groups multiple buttons together.',
    template: `
      <sl-button-bar>
        <sl-button>Button 1</sl-button>
        <sl-button>Button 2</sl-button>
      </sl-button-bar>
    `
  })
};

export const MenuButton: StoryObj = {
  render: () => ({
    description: 'A menu button combines a button with a dropdown menu of options.',
    template: `
      <sl-menu-button>
          <sl-menu-item>Option 1</sl-menu-item>
          <sl-menu-item>Option 2</sl-menu-item>
          <sl-menu-item>Option 3</sl-menu-item>
      </sl-menu-button>
    `
  })
};

export const SegmentedControl: StoryObj = {
  render: () => ({
    description:
      'A segmented control lets users switch between a small set of related options. The selected option is shown with a filled background.',
    template: `
      <sl-segmented-control aria-label="View" value="list">
        <sl-segmented-control-item value="list">List</sl-segmented-control-item>
        <sl-segmented-control-item value="grid">Grid</sl-segmented-control-item>
        <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
      </sl-segmented-control>
    `
  })
};

export const ToggleButton: StoryObj = {
  render: () => ({
    description:
      'You can bind actions to buttons using the (sl-toggle) event to respond to toggle state changes.',
    props: {
      action: (event: Event) => console.log('Button toggled, current value:', event)
    },
    template: '<sl-toggle-button (sl-toggle)="action($event)">Toggle me</sl-toggle-button>'
  })
};

export const ToggleGroup: StoryObj = {
  render: () => ({
    description:
      'A toggle group lets users control related actions with clear visual feedback in a compact UI element.',
    template: `
      <sl-toggle-group>
        <sl-toggle-button>Option 1</sl-toggle-button>
        <sl-toggle-button>Option 2</sl-toggle-button>
        <sl-toggle-button>Option 3</sl-toggle-button>
      </sl-toggle-group>
    `
  })
};

export const ToolBar: StoryObj = {
  render: () => ({
    description: 'A toolbar groups multiple actions together in a single horizontal row.',
    template: `
      <sl-tool-bar>
        <sl-button>Button 1</sl-button>
        <sl-button>Button 2</sl-button>
        <sl-button>Button 3</sl-button>
      </sl-tool-bar>
    `
  })
};
