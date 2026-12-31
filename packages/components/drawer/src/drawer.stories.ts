import '@sl-design-system/button/register.js';
import '@sl-design-system/form/register.js';
import '@sl-design-system/text-field/register.js';
import { type TemplateResult, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import './register.js';
import preview from '#storybook/preview.js';
import { type Drawer } from './drawer.js';

type Props = Pick<
  Drawer,
  'closedBy' | 'hideBackdrop' | 'hideCloseButton' | 'lockScroll' | 'open' | 'placement'
> & {
  body(): TemplateResult;
  footer?(): TemplateResult;
  heading: string;
  maxSize?: string;
  size?: string;
};

const meta = preview.type<{ args: Props }>().meta({
  title: 'Overlay/Drawer',
  tags: ['draft'],
  args: {
    body: () => html`
      <p>
        The page behind the drawer stays interactive. Press Escape, click outside the drawer or use
        the close button to close it.
      </p>
      <p>On a screen of 600px or narrower, the drawer is a bottom sheet you can drag down.</p>
    `,
    heading: 'Drawer',
    hideBackdrop: false,
    hideCloseButton: false,
    lockScroll: false,
    open: false,
    placement: 'inline-end'
  },
  argTypes: {
    body: { table: { disable: true } },
    closedBy: {
      control: 'inline-radio',
      options: ['any', 'none']
    },
    footer: { table: { disable: true } },
    maxSize: { control: 'text' },
    placement: {
      control: 'inline-radio',
      options: ['inline-start', 'inline-end', 'block-start', 'block-end']
    },
    size: { control: 'text' }
  },
  render: ({
    body,
    closedBy,
    footer,
    heading,
    hideBackdrop,
    hideCloseButton,
    lockScroll,
    maxSize,
    open,
    placement,
    size
  }) => html`
    <sl-button command="--toggle-drawer" commandfor="drawer">Toggle drawer</sl-button>
    <sl-drawer
      ?hide-backdrop=${hideBackdrop}
      ?hide-close-button=${hideCloseButton}
      ?lock-scroll=${lockScroll}
      ?open=${open}
      closedby=${ifDefined(closedBy)}
      id="drawer"
      placement=${ifDefined(placement)}
      style=${styleMap({ '--sl-drawer-size': size, '--sl-drawer-max-size': maxSize })}>
      <h2 slot="heading">${heading}</h2>
      ${body()} ${footer?.() ?? nothing}
    </sl-drawer>
  `
});

export const Basic = meta.story();

export const Open = meta.story({
  args: { open: true }
});

export const LockScroll = meta.story({
  args: {
    body: () => html`
      <p>
        With <code>lock-scroll</code>, the drawer is modal: the page behind it does not scroll, is
        covered by a backdrop and cannot be interacted with.
      </p>
    `,
    heading: 'Modal drawer',
    lockScroll: true,
    open: true
  }
});

export const Footer = meta.story({
  args: {
    body: () => html`
      <p>
        This drawer has <code>closedby="none"</code> and <code>hide-close-button</code>, so the
        buttons in the footer are the way to close it.
      </p>
      <sl-form>
        <sl-form-field label="First name">
          <sl-text-field name="firstName"></sl-text-field>
        </sl-form-field>
        <sl-form-field label="Last name">
          <sl-text-field name="lastName"></sl-text-field>
        </sl-form-field>
      </sl-form>
    `,
    closedBy: 'none',
    footer: () => html`
      <sl-button command="--hide-drawer" commandfor="drawer" slot="buttonbar">Cancel</sl-button>
      <sl-button command="--hide-drawer" commandfor="drawer" slot="buttonbar" variant="primary">
        Save
      </sl-button>
    `,
    heading: 'Edit student',
    hideCloseButton: true,
    open: true
  }
});

export const Overflow = meta.story({
  args: {
    body: () => html`
      ${Array.from(
        { length: 40 },
        (_, index) => html`<p>Paragraph ${index + 1}: the body scrolls, the footer does not.</p>`
      )}
    `,
    footer: () => html`
      <sl-button command="--hide-drawer" commandfor="drawer" slot="buttonbar">Close</sl-button>
    `,
    heading: 'A long heading that needs more than a single line in a drawer of this size',
    open: true,
    size: '320px'
  }
});

export const BlockEnd = meta.story({
  args: {
    body: () => html`<p>With a block placement, <code>--sl-drawer-size</code> is the height.</p>`,
    heading: 'Bottom drawer',
    open: true,
    placement: 'block-end',
    size: '240px'
  }
});

export const Anchored = meta.story({
  args: {
    body: () => html`
      <p>
        The <code>dialog</code> part is anchored to the bottom of the banner. The drawer still gets
        its width and other insets from <code>placement</code>.
      </p>
    `,
    heading: 'Anchored drawer',
    open: true,
    size: '320px'
  },
  parameters: { layout: 'fullscreen' },
  render: ({ body, closedBy, heading, open, placement, size }) => html`
    <style>
      #banner {
        anchor-name: --banner;
        background: var(--sl-color-background-accent-blue-subtle);
        padding: var(--sl-size-300);
      }

      main {
        padding: var(--sl-size-300);
      }

      @media (width > 600px) {
        #drawer::part(dialog) {
          inset-block-start: anchor(bottom);
          position-anchor: --banner;
        }
      }
    </style>
    <div id="banner">Banner</div>
    <main>
      <sl-button command="--toggle-drawer" commandfor="drawer">Toggle drawer</sl-button>
    </main>
    <sl-drawer
      ?open=${open}
      closedby=${ifDefined(closedBy)}
      id="drawer"
      placement=${ifDefined(placement)}
      style=${styleMap({ '--sl-drawer-size': size })}>
      <h2 slot="heading">${heading}</h2>
      ${body()}
    </sl-drawer>
  `
});
