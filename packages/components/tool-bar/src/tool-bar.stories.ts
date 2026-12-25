import {
  faAlignCenter,
  faAlignLeft,
  faAlignRight,
  faArrowDownToLine,
  faArrowDownWideShort,
  faArrowTurnLeftDown,
  faArrowUpFromBracket,
  faBarsFilter,
  faBold,
  faBoxArchive,
  faCopy,
  faFont,
  faGear,
  faItalic,
  faListOl,
  faListUl,
  faPaperPlane,
  faPaste,
  faPen,
  faRotateLeft,
  faRotateRight,
  faScissors,
  faStrikethrough,
  faTrash,
  faUnderline,
  faUniversalAccess
} from '@fortawesome/pro-regular-svg-icons';
import {
  faAlignCenter as fasAlignCenter,
  faAlignLeft as fasAlignLeft,
  faAlignRight as fasAlignRight,
  faBold as fasBold,
  faItalic as fasItalic,
  faListOl as fasListOl,
  faListUl as fasListUl,
  faStrikethrough as fasStrikethrough,
  faUnderline as fasUnderline,
  faUniversalAccess as fasUniversalAccess
} from '@fortawesome/pro-solid-svg-icons';
import { msg } from '@lit/localize';
import { announce } from '@sl-design-system/announcer';
import { type Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/menu/register.js';
import { type SlToggleEvent } from '@sl-design-system/shared/events.js';
import { type ToggleButton } from '@sl-design-system/toggle-button';
import '@sl-design-system/toggle-button/register.js';
import '@sl-design-system/toggle-group/register.js';
import '@sl-design-system/tooltip/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { type TemplateResult, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import './register.js';
import { type ToolBar } from './tool-bar.js';

interface Props extends Pick<ToolBar, 'align' | 'contained' | 'disabled' | 'inverted' | 'fill'> {
  description?: string | TemplateResult;
  itemsOutsideContainer?(args: Props): TemplateResult;
  items?(args: Props): TemplateResult;
  resizable?: boolean;
  width?: string;
  enableLogging?: boolean;
}
type Story = StoryObj<Props>;

Icon.register(
  faAlignCenter,
  faAlignLeft,
  faAlignRight,
  faArrowDownToLine,
  faArrowDownWideShort,
  faArrowTurnLeftDown,
  faArrowUpFromBracket,
  faBarsFilter,
  faBold,
  faBoxArchive,
  faCopy,
  faFont,
  faGear,
  faItalic,
  faListOl,
  faListUl,
  faPaperPlane,
  faPaste,
  faPen,
  faRotateLeft,
  faRotateRight,
  faScissors,
  faStrikethrough,
  faTrash,
  faUnderline,
  faUniversalAccess,
  fasAlignCenter,
  fasAlignLeft,
  fasAlignRight,
  fasBold,
  fasItalic,
  fasListOl,
  fasListUl,
  fasStrikethrough,
  fasUnderline,
  fasUniversalAccess
);

export default {
  title: 'Actions/Tool bar',
  args: {
    resizable: true,
    enableLogging: false
  },
  argTypes: {
    align: {
      control: 'inline-radio',
      options: ['start', 'end']
    },
    contained: {
      control: 'boolean'
    },
    description: {
      table: { disable: true }
    },
    disabled: {
      control: 'boolean'
    },
    inverted: {
      control: 'boolean'
    },
    items: {
      table: { disable: true }
    },
    itemsOutsideContainer: {
      table: { disable: true }
    },
    resizable: {
      control: 'boolean'
    },
    fill: {
      control: 'inline-radio',
      options: ['ghost', 'outline']
    }
  },
  render: args => {
    const {
      align,
      contained,
      description,
      disabled,
      inverted,
      items,
      resizable,
      fill,
      width,
      itemsOutsideContainer,
      enableLogging
    } = args;
    return html`
      ${description ? html`<p>${description}</p>` : nothing}
      <style>
        ${resizable ? '.container { overflow: auto; resize: horizontal; }' : nothing}
          .container:has(sl-tool-bar:not([contained])) {
          padding: 6px; /* place for focus outline */
        }

        .container:has(sl-tool-bar[inverted]:not([contained])) {
          background: var(--sl-color-background-primary-bold);
          padding: 1.2rem;
        }

        #logging {
          margin-top: 1rem;
          max-height: 300px;
          overflow: auto;
        }
        #logging:not(:empty) {
          border: 1px solid var(--sl-color-border-accent-grey-plain);
          padding: 0.5rem;
        }

        .wrapper {
          display: flex;
          gap: 1rem;
        }

        .container sl-tool-bar {
          flex: ${resizable && !width ? '1 1 0' : '0 1 auto'};
          min-inline-size: 0;
        }
      </style>
      <div class="container">
        <div class="wrapper">
          ${itemsOutsideContainer?.(args)}
          <sl-tool-bar
            ?contained=${contained}
            ?disabled=${disabled}
            ?inverted=${inverted}
            align=${ifDefined(align)}
            fill=${ifDefined(fill)}
            style="inline-size: ${width ?? 'auto'}"
            aria-label="Tool bar example">
            ${items?.(args)}
          </sl-tool-bar>
        </div>
      </div>
      ${enableLogging ? html`<div id="logging"></div>` : nothing}
    `;
  }
} satisfies Meta<Props>;

export const Basic: Story = {
  args: {
    description:
      'This example shows a typical tool bar with buttons and menus. You can resize the tool bar by dragging the right edge. This showcases how the tool bar can adapt to different widths and overflow items in a menu.\n' +
      'By default a tool bar does not have any padding and has no border. Please make sure that the focus outlines of the buttons are still visible.',
    items: () => html`
      <sl-button fill="outline">Button</sl-button>
      <sl-button fill="outline">
        <sl-icon name="far-scissors"></sl-icon>
        Cut
      </sl-button>
      <sl-button aria-disabled="true" fill="outline">
        <sl-icon name="far-copy"></sl-icon>
        Copy
      </sl-button>
      <sl-button fill="outline">
        <sl-icon name="far-paste"></sl-icon>
        Paste
      </sl-button>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-menu-button>
        <div slot="button">Edit</div>
        <sl-menu-item>
          <sl-icon name="far-pen"></sl-icon>
          Rename...
        </sl-menu-item>
        <sl-menu-item>
          <sl-icon name="far-trash"></sl-icon>
          Delete...
        </sl-menu-item>
      </sl-menu-button>
      <sl-menu-button fill="outline">
        <div slot="button">More</div>
        <sl-menu-item>
          <sl-icon name="far-copy"></sl-icon>
          Duplicate
        </sl-menu-item>
        <sl-menu-item aria-disabled="true">
          <sl-icon name="far-trash"></sl-icon>
          Remove (disabled)
        </sl-menu-item>
        <sl-menu-item>
          <sl-icon name="far-paste"></sl-icon>
          Paste special...
        </sl-menu-item>
        <sl-menu-item>
          Add holidays
          <sl-menu slot="submenu">
            <sl-menu-item>North</sl-menu-item>
            <sl-menu-item>Middle</sl-menu-item>
            <sl-menu-item>South</sl-menu-item>
          </sl-menu>
        </sl-menu-item>
      </sl-menu-button>
    `
  }
};

export const Contained: Story = {
  args: {
    ...Basic.args,
    description:
      'This example shows a contained tool bar with a border and padding. The border and spacing help distinguish the tool bar from the surrounding content.',
    contained: true
  }
};

export const AlignEnd: Story = {
  args: {
    ...Basic.args,
    align: 'end',
    description: 'This example shows a tool bar with items aligned to the end.'
  }
};

export const Disabled: Story = {
  args: {
    ...Basic.args,
    description:
      'This example shows a disabled tool bar. The toolbar and its items, including the "Copy" button, are aria-disabled but remain focusable to support accessible keyboard navigation.',
    disabled: true
  }
};

export const Empty: Story = {
  args: {
    description:
      'This example shows an empty (contained) tool bar. It should not take up any space.',
    contained: true
  }
};

export const Groups: Story = {
  args: {
    description:
      'This example shows a tool bar with groups. Every group is a tab stop: use Tab to move between the groups and the left and right arrow keys to move within a group. Resize the tool bar to see that groups move to the overflow menu as a whole.',
    fill: 'ghost',
    items: () => html`
      <sl-tool-bar-group label="Formatting" selects="multiple">
        <sl-toggle-button aria-label="Bold" pressed>
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Underline">
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-tool-bar-group>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-tool-bar-group label="View" selects="single">
        <sl-toggle-button pressed>Day</sl-toggle-button>
        <sl-toggle-button>Week</sl-toggle-button>
        <sl-toggle-button>Month</sl-toggle-button>
      </sl-tool-bar-group>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-tool-bar-group label="Clipboard">
        <sl-button>
          <sl-icon name="far-scissors"></sl-icon>
          Cut
        </sl-button>
        <sl-button>
          <sl-icon name="far-copy"></sl-icon>
          Copy
        </sl-button>
        <sl-button>
          <sl-icon name="far-paste"></sl-icon>
          Paste
        </sl-button>
      </sl-tool-bar-group>
    `
  }
};

export const GroupsInverted: Story = {
  args: {
    ...Groups.args,
    contained: true,
    description: 'This example shows an inverted tool bar with groups and toggle buttons.',
    inverted: true
  }
};

export const RichTextEditor: Story = {
  args: {
    description:
      'This example shows a tool bar for a rich text editor. The buttons are not connected to an editor.',
    fill: 'ghost',
    items: () => html`
      <sl-tool-bar-group label="History">
        <sl-button aria-label="Undo">
          <sl-icon name="far-rotate-left"></sl-icon>
        </sl-button>
        <sl-button aria-label="Redo">
          <sl-icon name="far-rotate-right"></sl-icon>
        </sl-button>
      </sl-tool-bar-group>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-tool-bar-group label="Text style">
        <sl-menu-button>
          <span slot="button">Paragraph</span>
          <sl-menu-item>Paragraph</sl-menu-item>
          <sl-menu-item>Heading</sl-menu-item>
          <sl-menu-item>Subheading</sl-menu-item>
        </sl-menu-button>
      </sl-tool-bar-group>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-tool-bar-group label="Formatting" selects="multiple">
        <sl-toggle-button aria-label="Bold" pressed>
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Underline">
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Strikethrough">
          <sl-icon name="far-strikethrough" slot="default"></sl-icon>
          <sl-icon name="fas-strikethrough" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-tool-bar-group>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-tool-bar-group label="Alignment" selects="single">
        <sl-toggle-button aria-label="Align left" pressed>
          <sl-icon name="far-align-left" slot="default"></sl-icon>
          <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Align center">
          <sl-icon name="far-align-center" slot="default"></sl-icon>
          <sl-icon name="fas-align-center" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Align right">
          <sl-icon name="far-align-right" slot="default"></sl-icon>
          <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-tool-bar-group>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-tool-bar-group label="Lists" selects="single">
        <sl-toggle-button aria-label="Bulleted list">
          <sl-icon name="far-list-ul" slot="default"></sl-icon>
          <sl-icon name="fas-list-ul" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button aria-label="Numbered list">
          <sl-icon name="far-list-ol" slot="default"></sl-icon>
          <sl-icon name="fas-list-ol" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-tool-bar-group>
    `
  }
};

export const FitContent: Story = {
  args: {
    description: 'This example shows a tool bar with items that fit their content.',
    items: () => html`
      <sl-button fill="outline">Bold</sl-button>
      <sl-button fill="outline">Italic</sl-button>
      <sl-button fill="outline">Underline</sl-button>
      <sl-button fill="outline">Other</sl-button>
    `,
    width: 'fit-content',
    contained: true
  }
};

export const NestedContent: Story = {
  args: {
    description:
      'This example shows a tool bar with a single button that is wrapped in two <div> elements. This is to check that nested content is handled correctly.',
    items: () => html`
      <div>
        <div><sl-button fill="outline">Simple</sl-button></div>
      </div>
    `,
    width: 'fit-content',
    contained: true
  }
};

export const Inverted: Story = {
  args: {
    description: html`
      This example shows a tool bar with inverted buttons. You have to set the
      <code>inverted</code> attribute on the tool bar, otherwise the menu button will not be
      inverted. By default, a tool bar does not have any padding and has no border. Please make sure
      that the focus outlines of the buttons are still visible.
    `,
    inverted: true,
    items: () => html`
      <sl-button fill="outline">Action 1</sl-button>
      <sl-button fill="outline">Action 2</sl-button>
      <sl-tool-bar-divider></sl-tool-bar-divider>
      <sl-button fill="outline">Action 3</sl-button>
      <sl-button fill="outline">Action 4</sl-button>
      <sl-button fill="outline">Action 5</sl-button>
      <sl-button fill="outline">Action 6</sl-button>
      <sl-button fill="outline">Action 7</sl-button>
      <sl-button fill="outline">Action 8</sl-button>
    `
  }
};

export const InvertedContained: Story = {
  args: {
    contained: true,
    description: html`
      This example shows a contained tool bar with inverted buttons and a width set to 400px.
    `,
    inverted: true,
    items: () => html`
      <sl-button fill="outline">Action 1</sl-button>
      <sl-button fill="outline">Action 2</sl-button>
      <sl-button fill="outline">Action 3</sl-button>
      <sl-button fill="outline">Action 4</sl-button>
      <sl-button fill="outline">Action 5</sl-button>
      <sl-button fill="outline">Action 6</sl-button>
    `,
    width: '414px'
  }
};

export const ClickEvents: Story = {
  args: {
    width: '250px',
    enableLogging: true,
    description:
      'This example shows a tool bar with buttons that log click events to the console to show how to handle click events on buttons and menu items.',
    items: () => {
      const handleClick = (event: Event, actionName: string) => {
        console.log(`${actionName} clicked`, event);
        const logging = document.getElementById('logging');
        if (logging) {
          const logEntry = document.createElement('div');
          logEntry.textContent = `${actionName} clicked`;
          logging.prepend(logEntry);
          announce(`${actionName} clicked`); // for screen readers
        }
      };

      return html`
        <sl-button @click=${(e: Event) => handleClick(e, 'Button 1')} fill="outline"
          >Button 1</sl-button
        >
        <sl-button @click=${(e: Event) => handleClick(e, 'Button 2')} fill="outline">
          <sl-icon name="far-gear"></sl-icon>
          Button 2
        </sl-button>
        <sl-tool-bar-divider></sl-tool-bar-divider>
        <sl-button @click=${(e: Event) => handleClick(e, 'Button 3')} fill="outline">
          <sl-icon name="far-pen"></sl-icon>
          Button 3
        </sl-button>
        <sl-menu-button fill="outline">
          <div slot="button">Menu</div>
          <sl-menu-item @click=${(e: Event) => handleClick(e, 'Menu Item 1')}>
            <sl-icon name="far-pen"></sl-icon>
            Item 1
          </sl-menu-item>
          <sl-menu-item @click=${(e: Event) => handleClick(e, 'Menu Item 2')}>
            <sl-icon name="far-trash"></sl-icon>
            Item 2
          </sl-menu-item>
        </sl-menu-button>
      `;
    }
  }
};

export const Overflow: Story = {
  args: {
    ...Basic.args,
    contained: true,
    description: 'This example shows a tool bar with many items that overflow into a menu.',
    width: '100px'
  }
};

export const SingleMenuButton: Story = {
  args: {
    description:
      'This example shows a tool bar that contains only a single menu button. The tool bar should not show an overflow menu, since the menu button fits. Resize the tool bar by dragging its right edge: when it becomes too narrow for the menu button, the button moves into the overflow menu, and when you make it wider again the menu button should reappear. The menu item labels use <code>msg()</code> from <code>@lit/localize</code> to imitate translated content, which verifies that the overflow menu shows clean labels without Lit marker comments.',
    items: () => html`
      <sl-menu-button>
        <span slot="button">Actions</span>
        <sl-menu-item>
          <sl-icon name="far-copy"></sl-icon>
          ${msg('Copy')}
        </sl-menu-item>
        <sl-menu-item>
          <sl-icon name="far-paste"></sl-icon>
          ${msg('Paste')}
        </sl-menu-item>
        <sl-menu-item>
          <sl-icon name="far-pen"></sl-icon>
          ${msg('Edit')}
        </sl-menu-item>
      </sl-menu-button>
    `
  }
};

export const State: Story = {
  args: {
    description:
      'This example shows how the tool bar automatically updates when the aria-disabled state of buttons changes. Note that the buttons remain focusable even when disabled.',
    itemsOutsideContainer: () => {
      const onClick = (event: SlToggleEvent<boolean>) => {
        const toggle = event.currentTarget as ToggleButton;
        const container = toggle.closest('.container');
        const buttons = container?.querySelectorAll<Button>('sl-button');

        buttons?.forEach((button: Button) => {
          button.ariaDisabled = event.detail ? 'true' : null;
        });

        announce(event.detail ? 'Actions disabled' : 'Actions enabled');
      };

      return html`
        <style>
          .container sl-toggle-button {
            height: var(--sl-size-450);
          }
        </style>
        <sl-toggle-button
          aria-controls="action-1 action-2 action-3"
          @sl-toggle=${onClick}
          fill="outline">
          <sl-icon name="far-universal-access" slot="default"></sl-icon>
          <sl-icon name="fas-universal-access" slot="pressed"></sl-icon>
          Toggle disabled state
        </sl-toggle-button>
      `;
    },
    items: () => {
      return html`
        <sl-button id="action-1" fill="outline">Action 1</sl-button>
        <sl-button id="action-2" fill="outline">Action 2</sl-button>
        <sl-button id="action-3" fill="outline">Action 3</sl-button>
      `;
    }
  }
};

export const Tooltips: Story = {
  args: {
    description: 'This example shows a tool bar with different tooltip techniques on the buttons.',
    items: () => html`
      <sl-button fill="outline" id="bold">
        <sl-icon name="far-bold"></sl-icon>
      </sl-button>
      <sl-tooltip for="bold">Bold</sl-tooltip>

      <sl-button fill="outline" tooltip="Italic">
        <sl-icon name="far-italic"></sl-icon>
      </sl-button>

      <sl-button aria-disabled="true" fill="outline" tooltip="Underline (disabled)">
        <sl-icon name="far-underline"></sl-icon>
      </sl-button>
    `
  }
};

export const Combination: Story = {
  render: () => html`
    <style>
      .container {
        align-items: center;
        border-radius: var(--sl-size-borderRadius-default);
        box-shadow: var(--sl-elevation-shadow-overflow);
        display: flex;
        gap: var(--sl-size-100);
        inline-size: 400px;
        overflow: auto;
        padding: var(--sl-size-100);
        resize: horizontal;

        > span {
          flex-shrink: 0;
        }
      }

      .container sl-tool-bar {
        flex: 1 1 auto;
        min-inline-size: 0;
      }
    </style>
    <p>
      This example shows a tool bar with a combination of other elements and styles. The container
      has a max inline size, which the tool bar should respect.
    </p>
    <div class="container">
      <span>Some text in front</span>
      <sl-tool-bar align="end" aria-label="Combination example">
        <sl-button fill="outline">Button 1</sl-button>
        <sl-button fill="outline">Button 2</sl-button>
        <sl-button fill="outline">Button 3</sl-button>
        <sl-button fill="outline">Button 4</sl-button>
        <sl-button fill="outline">Button 5</sl-button>
        <sl-button fill="outline">Button 6</sl-button>
        <sl-button fill="outline">Button 7</sl-button>
      </sl-tool-bar>
    </div>
  `
};

export const MixedVariantsAndFills: Story = {
  render: () => {
    const makeMixedButtons = (inverted = false) =>
      inverted
        ? html`
            <sl-button aria-label="Copy to clipboard" variant="inverted" fill="outline"
              ><sl-icon name="far-copy"></sl-icon
            ></sl-button>
            <sl-tool-bar-divider></sl-tool-bar-divider>
            <sl-button variant="inverted" fill="solid">Save</sl-button>
            <sl-button variant="inverted" fill="ghost">Approve</sl-button>
            <sl-button variant="inverted" fill="link">Details</sl-button>
            <sl-tool-bar-divider></sl-tool-bar-divider>
            <sl-button variant="inverted" fill="outline">Share</sl-button>
            <sl-button variant="inverted" fill="outline">Delete</sl-button>
            <sl-tool-bar-divider></sl-tool-bar-divider>
            <sl-menu-button aria-label="Settings" variant="inverted" fill="outline">
              <sl-icon name="far-gear" slot="button"></sl-icon>
              <span slot="button">Settings</span>
              <sl-menu-item>
                <sl-icon name="far-pen"></sl-icon>
                Rename
              </sl-menu-item>
              <sl-menu-item>
                <sl-icon name="far-box-archive"></sl-icon>
                Archive
              </sl-menu-item>
            </sl-menu-button>
            <sl-menu-button aria-label="More options" variant="inverted" fill="link">
              <span slot="button">More</span>
              <sl-menu-item>History</sl-menu-item>
              <sl-menu-item>Activity</sl-menu-item>
            </sl-menu-button>
            <sl-button aria-label="Accessibility settings" variant="inverted" fill="outline"
              ><sl-icon name="far-universal-access"></sl-icon
            ></sl-button>
          `
        : html`
            <sl-button aria-label="Copy to clipboard"
              ><sl-icon name="far-copy"></sl-icon
            ></sl-button>
            <sl-button aria-label="Edit item"><sl-icon name="far-pen"></sl-icon></sl-button>
            <sl-button aria-label="Paste from clipboard"
              ><sl-icon name="far-paste"></sl-icon
            ></sl-button>
            <sl-tool-bar-divider></sl-tool-bar-divider>
            <sl-button fill="solid" variant="primary">Publish</sl-button>
            <sl-button variant="secondary" fill="outline">Secondary</sl-button>
            <sl-button variant="success" fill="ghost">Approve</sl-button>
            <sl-button variant="warning" fill="solid">Review</sl-button>
            <sl-button variant="info" fill="link">Info</sl-button>
            <sl-button variant="danger" fill="solid">Delete</sl-button>
            <sl-tool-bar-divider></sl-tool-bar-divider>
            <sl-button fill="ghost">Archive</sl-button>
            <sl-menu-button aria-label="Settings" variant="secondary" fill="outline">
              <sl-icon name="far-gear" slot="button"></sl-icon>
              <span slot="button">Settings</span>
              <sl-menu-item>
                <sl-icon name="far-pen"></sl-icon>
                Rename
              </sl-menu-item>
              <sl-menu-item>
                <sl-icon name="far-box-archive"></sl-icon>
                Archive
              </sl-menu-item>
            </sl-menu-button>
            <sl-menu-button aria-label="Create options" variant="primary" fill="ghost">
              <span slot="button">Create</span>
              <sl-menu-item>New document</sl-menu-item>
              <sl-menu-item>Duplicate</sl-menu-item>
            </sl-menu-button>
            <sl-tool-bar-divider></sl-tool-bar-divider>
            <sl-button aria-label="Accessibility settings"
              ><sl-icon name="far-universal-access"></sl-icon
            ></sl-button>
            <sl-button fill="outline">Share</sl-button>
          `;
    return html`
      <style>
        sl-tool-bar[inverted]:not([contained]) {
          background: var(--sl-elevation-surface-raised-primary);
        }
        .mixed-grid {
          display: grid;
          gap: 1rem;
          grid-template-columns: repeat(2, 1fr);
        }
        .mixed-grid .item {
          min-inline-size: 0;
          overflow: auto;
          resize: horizontal;
          padding: 4px; /* room for focus outlines */
        }
        .mixed-grid .item.non-contained-space {
          padding: 6px; /* extra room for non-contained focus outlines */
        }
        .mixed-grid .non-contained-surface {
          padding: 6px;
        }
        .mixed-grid .inverted-surface {
          background: var(--sl-elevation-surface-raised-primary);
          padding: var(--sl-size-100);
        }
        .mixed-grid sl-tool-bar {
          min-inline-size: 0;
        }
        .label {
          font-weight: 600;
          font-size: 0.875rem;
          color: var(--sl-color-text-subtle);
          margin: 0 0 0.5rem 0;
        }
      </style>
      <div class="container">
        <h2>Overview</h2>
        <p>
          This story demonstrates toolbars with mixed button variants and fill values. Buttons with
          explicit <code>fill</code> or <code>variant</code> keep their own value regardless of what
          the toolbar propagates. Drag the right edge of each toolbar to see overflow behavior.
        </p>
        <p>
          <strong>Inverted accessibility note:</strong> The inverted example shows only buttons with
          sufficient color contrast on dark backgrounds. It uses explicit
          <code>inverted</code> controls in multiple fills (<code>outline</code>,
          <code>solid</code>, <code>ghost</code>, <code>link</code>). Icon-only controls and menu
          buttons include explicit accessible names.
        </p>

        <h3>Examples</h3>
        <div class="mixed-grid">
          <!-- With fill set on toolbar -->
          <div class="item">
            <div class="label">With fill="outline" (inherited)</div>
            <sl-tool-bar aria-label="Mixed buttons with fill" contained fill="outline">
              ${makeMixedButtons()}
            </sl-tool-bar>
          </div>

          <!-- Without fill set on toolbar -->
          <div class="item">
            <div class="label">Without fill on toolbar (mixed explicit fills)</div>
            <sl-tool-bar aria-label="Mixed buttons without toolbar fill" contained>
              ${makeMixedButtons()}
            </sl-tool-bar>
          </div>

          <!-- With ghost fill -->
          <div class="item">
            <div class="label">With fill="ghost" (inherited)</div>
            <sl-tool-bar aria-label="Mixed buttons with ghost fill" contained fill="ghost">
              ${makeMixedButtons()}
            </sl-tool-bar>
          </div>

          <!-- Inverted with mixed fills -->
          <div class="item">
            <div class="label">Inverted with mixed fills (accessible names)</div>
            <sl-tool-bar aria-label="Inverted mixed buttons" contained inverted fill="outline">
              ${makeMixedButtons(true)}
            </sl-tool-bar>
          </div>

          <!-- Non-contained without fill -->
          <div class="item non-contained-space">
            <div class="label">Non-contained without fill</div>
            <div class="non-contained-surface">
              <sl-tool-bar aria-label="Non-contained mixed buttons">
                ${makeMixedButtons()}
              </sl-tool-bar>
            </div>
          </div>

          <!-- Non-contained inverted -->
          <div class="item non-contained-space">
            <div class="label">Non-contained inverted without fill</div>
            <div class="inverted-surface">
              <sl-tool-bar aria-label="Non-contained inverted mixed buttons" inverted>
                ${makeMixedButtons(true)}
              </sl-tool-bar>
            </div>
          </div>
        </div>

        <p>
          <strong>Note:</strong>
        </p>
        <ul>
          <li>
            This story mixes all supported button fills: <code>outline</code>, <code>solid</code>,
            <code>ghost</code>, and <code>link</code>.
          </li>
          <li>
            It mixes variants <code>primary</code>, <code>secondary</code>, <code>success</code>,
            <code>warning</code>, <code>info</code>, and <code>danger</code> on both buttons and
            menu buttons.
          </li>
          <li>
            In the inverted examples, combinations are intentionally limited to maintain readable
            contrast while still demonstrating different fill values (solid, ghost, outline, link).
          </li>
        </ul>
      </div>
    `;
  }
};

export const Examples: Story = {
  render: () => {
    const pageOptions = html`
        <sl-button tooltip="Accessibility">
          <sl-icon name="far-universal-access"></sl-icon>
        </sl-button>

        <sl-menu-button>
          <sl-icon name="far-arrow-down-to-line" slot="button"></sl-icon>
          <span slot="button">Insert</span>
          <sl-menu-item>Image</sl-menu-item>
          <sl-menu-item>Table</sl-menu-item>
          <sl-menu-item>Link</sl-menu-item>
          <sl-menu-item>Code snippet</sl-menu-item>
          <sl-menu-item>Quote</sl-menu-item>
        </sl-menu-button>

        <sl-menu-button>
          <sl-icon name="far-arrow-up-from-bracket" slot="button"></sl-icon>
          <span slot="button">Export</span>
          <sl-menu-item>... as PDF</sl-menu-item>
          <sl-menu-item>... as txt</sl-menu-item>
          <sl-menu-item>... as HTML</sl-menu-item>
        </sl-menu-button>

        <sl-button tooltip="Edit">
          <sl-icon name="far-pen"></sl-icon>
        </sl-button>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-button>
          <sl-icon name="xmark"></sl-icon>
          Cancel
        </sl-button>
      `,
      options = html`
        <sl-button tooltip="Copy">
          <sl-icon name="far-copy"></sl-icon>
        </sl-button>
        <sl-button tooltip="Edit">
          <sl-icon name="far-pen"></sl-icon>
        </sl-button>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-button>
          <sl-icon name="far-box-archive"></sl-icon>
          Archive
        </sl-button>
        <sl-button>
          <sl-icon name="far-trash"></sl-icon>
          Delete
        </sl-button>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-button>
          <sl-icon name="far-paper-plane"></sl-icon>
          Send
        </sl-button>
      `,
      filteringAndSorting = html`
        <sl-button tooltip="Copy">
          <sl-icon name="far-copy"></sl-icon>
        </sl-button>
        <sl-button tooltip="Enter">
          <sl-icon name="far-arrow-turn-left-down"></sl-icon>
        </sl-button>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-button tooltip="Filter">
          <sl-icon name="far-bars-filter"></sl-icon>
        </sl-button>
        <sl-button tooltip="Sort descending">
          <sl-icon name="far-arrow-down-wide-short"></sl-icon>
        </sl-button>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-menu-button>
          <sl-icon name="far-arrow-down-to-line" slot="button"></sl-icon>
          <span slot="button">Insert</span>
          <sl-menu-item>Image</sl-menu-item>
          <sl-menu-item>Table</sl-menu-item>
          <sl-menu-item>Link</sl-menu-item>
          <sl-menu-item>Code snippet</sl-menu-item>
          <sl-menu-item>Quote</sl-menu-item>
        </sl-menu-button>
      `;
    return html`
      <style>
        sl-tool-bar[inverted]:not([contained]) {
          background: var(--sl-elevation-surface-raised-primary);
        }
        .grid {
          display: grid;
          gap: 1rem;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, max(480px, 100%/3)), 1fr));
        }
      </style>
      <div class="container">
        <p>
          This story shows various real-world toolbar configurations: icon-only buttons, menu
          buttons with icons, buttons with ARIA labels, primary/danger/inverted variants, and
          toolbar fills such as outline and ghost.
        </p>
        <div class="grid">
          <sl-tool-bar
            aria-label="Page options"
            contained
            fill="outline"
            style="inline-size: fit-content">
            ${pageOptions}
          </sl-tool-bar>
          <sl-tool-bar
            aria-label="Page options"
            contained
            inverted
            fill="outline"
            style="inline-size: fit-content">
            ${pageOptions}
          </sl-tool-bar>

          <sl-tool-bar aria-label="Options" contained fill="ghost" style="inline-size: fit-content"
            >${options}</sl-tool-bar
          >

          <sl-tool-bar
            aria-label="Options"
            contained
            inverted
            fill="ghost"
            style="inline-size: fit-content">
            ${options}
          </sl-tool-bar>

          <sl-tool-bar
            aria-label="Filtering and sorting"
            fill="ghost"
            style="inline-size: fit-content">
            ${filteringAndSorting}
          </sl-tool-bar>

          <div
            style="background: var(--sl-elevation-surface-raised-primary);  padding: var(--sl-size-100); inline-size: fit-content;">
            <sl-tool-bar
              aria-label="Filtering and sorting"
              inverted
              fill="ghost"
              style="inline-size: fit-content;">
              ${filteringAndSorting}
            </sl-tool-bar>
          </div>
        </div>
        <p>
          This last example has put in a div with extra padding for demonstration purposes. This
          prevents the white focus outline that overflows the toolbar from being invisible on the
          white background.
        </p>
        <p>
          Make sure that a toolbar with the inverted variant is on a dark background, because
          otherwise the focus outline will not be sufficiently visible against the background.
        </p>
      </div>
    `;
  }
};

export const All: Story = {
  render: () => {
    return html`
      <style>
        .container .wrapper {
          display: grid;
          align-items: center;
          grid-template-columns: auto 1fr 1fr;
          gap: 1rem;
        }

        .container sl-tool-bar {
          flex: 0 1 auto;
          min-inline-size: 0;
        }

        .wrapper > div {
          min-inline-size: 0;
        }
      </style>
      <div class="container">
        <div class="wrapper">
          <span></span>
          <span style="justify-self: center; grid-column: 2 / 3">Contained</span>
          <span style="justify-self: center; grid-column: 3 / 3">Non-contained (default)</span>

          <span>Ghost</span>
          <sl-tool-bar aria-label="Options" contained fill="ghost">
            <sl-button aria-label="Copy">Button 1</sl-button>
            <sl-button aria-label="Edit">Button 2</sl-button>
            <sl-button aria-label="Archive">Button 3</sl-button>
            <sl-button aria-label="Delete">Button 4</sl-button>
            <sl-button aria-label="Send">Button 5</sl-button>
          </sl-tool-bar>
          <sl-tool-bar aria-label="Options" fill="ghost">
            <sl-button aria-label="Copy">Button 1</sl-button>
            <sl-button aria-label="Edit">Button 2</sl-button>
            <sl-button aria-label="Archive">Button 3</sl-button>
            <sl-button aria-label="Delete">Button 4</sl-button>
            <sl-button aria-label="Send">Button 5</sl-button>
          </sl-tool-bar>

          <span>Outline</span>
          <sl-tool-bar aria-label="Options" contained fill="outline">
            <sl-button aria-label="Copy">Button 1</sl-button>
            <sl-button aria-label="Edit">Button 2</sl-button>
            <sl-button aria-label="Archive">Button 3</sl-button>
            <sl-button aria-label="Delete">Button 4</sl-button>
            <sl-button aria-label="Send">Button 5</sl-button>
          </sl-tool-bar>
          <sl-tool-bar aria-label="Options" fill="outline">
            <sl-button aria-label="Copy">Button 1</sl-button>
            <sl-button aria-label="Edit">Button 2</sl-button>
            <sl-button aria-label="Archive">Button 3</sl-button>
            <sl-button aria-label="Delete">Button 4</sl-button>
            <sl-button aria-label="Send">Button 5</sl-button>
          </sl-tool-bar>

          <span>Ghost inverted</span>
          <sl-tool-bar aria-label="Options" contained inverted fill="ghost">
            <sl-button aria-label="Copy">Button 1</sl-button>
            <sl-button aria-label="Edit">Button 2</sl-button>
            <sl-button aria-label="Archive">Button 3</sl-button>
            <sl-button aria-label="Delete">Button 4</sl-button>
            <sl-button aria-label="Send">Button 5</sl-button>
          </sl-tool-bar>
          <div style="background: var(--sl-elevation-surface-raised-primary); padding: 1.6rem;">
            <sl-tool-bar aria-label="Options" inverted fill="ghost">
              <sl-button aria-label="Copy">Button 1</sl-button>
              <sl-button aria-label="Edit">Button 2</sl-button>
              <sl-button aria-label="Archive">Button 3</sl-button>
              <sl-button aria-label="Delete">Button 4</sl-button>
              <sl-button aria-label="Send">Button 5</sl-button>
            </sl-tool-bar>
          </div>

          <span>Outline inverted</span>
          <sl-tool-bar aria-label="Options" contained inverted fill="outline">
            <sl-button aria-label="Copy">Button 1</sl-button>
            <sl-button aria-label="Edit">Button 2</sl-button>
            <sl-button aria-label="Archive">Button 3</sl-button>
            <sl-button aria-label="Delete">Button 4</sl-button>
            <sl-button aria-label="Send">Button 5</sl-button>
          </sl-tool-bar>
          <div style="background: var(--sl-elevation-surface-raised-primary); padding: 1.6rem;">
            <sl-tool-bar aria-label="Options" inverted fill="outline">
              <sl-button aria-label="Copy">Button 1</sl-button>
              <sl-button aria-label="Edit">Button 2</sl-button>
              <sl-button aria-label="Archive">Button 3</sl-button>
              <sl-button aria-label="Delete">Button 4</sl-button>
              <sl-button aria-label="Send">Button 5</sl-button>
            </sl-tool-bar>
          </div>
        </div>
      </div>
    `;
  }
};
