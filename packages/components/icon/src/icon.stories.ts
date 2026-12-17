import { faNarwhal as fadrNarwhal } from '@fortawesome/duotone-regular-svg-icons';
import { faNarwhal as fadNarwhal } from '@fortawesome/pro-duotone-svg-icons';
import { faPinata as falPinata } from '@fortawesome/pro-light-svg-icons';
import { far } from '@fortawesome/pro-regular-svg-icons';
import { faPinata as fasPinata } from '@fortawesome/pro-solid-svg-icons';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { Icon, type IconSize } from './icon.js';
import './register.js';

interface Props extends Pick<Icon, 'label' | 'name' | 'size'> {
  icons: string[];
  headingSize?: number;
}

const sizeName = (size: string): string => {
  switch (size) {
    case 'xs':
      return 'Extra Small';
    case 'sm':
      return 'Small';
    case 'md':
      return 'Medium';
    case 'lg':
      return 'Large';
    case 'xl':
      return 'Extra Large';
    case '2xl':
      return '2 Extra Large';
    case '3xl':
      return '3 Extra Large';
    case '4xl':
      return '4 Extra Large';
    default:
      return '2 Extra Small';
  }
};

const sizes: IconSize[] = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'];

const copyIconName = async (name: string): Promise<void> => {
  await navigator.clipboard.writeText(name);
};

const observeIconSizes = () => {
  let observer: ResizeObserver | undefined, frame: number | undefined;

  return (el: Element | undefined) => {
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
    observer?.disconnect();
    observer = undefined;

    if (!el) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      const sections = Array.from(el.querySelectorAll('section.copyable')),
        labels = Array.from(el.querySelectorAll('span.icon-size')),
        updates = new Map<Element, () => void>();

      observer = new ResizeObserver(entries => {
        entries.forEach(({ target }) => updates.get(target)?.());
      });

      sections.forEach((section, index) => {
        const icon = section.querySelector('sl-icon'),
          label = labels[index];
        if (!icon || !label) return;

        const update = () => {
          const { height, width } = icon.getBoundingClientRect();
          label.textContent = `${parseFloat(width.toFixed(2))}px × ${parseFloat(height.toFixed(2))}px`;
        };

        updates.set(icon, update);
        update();
        observer?.observe(icon);
      });
    });
  };
};

export default {
  title: 'Media/Icon',
  args: {
    icons: Object.keys(window.SLDS?.icons || {})
  },
  argTypes: {
    icons: {
      table: {
        disable: true
      }
    }
  },
  render: ({ icons }) => {
    icons = ['info', 'star', 'chevron-right', 'home-blank'];
    return html`
      <style>
        .icon-grid-container {
          container-type: inline-size;
        }

        .icon-grid {
          display: grid;
          grid-template-columns: max-content minmax(0, 1fr) max-content;
          align-items: center;
          gap: 16px;
        }

        @container (max-width: 600px) {
          .icon-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }

        section {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .copyable sl-icon {
          cursor: pointer;
        }
      </style>
      <div class="icon-grid-container">
        <div class="icon-grid" ${ref(observeIconSizes())}>
          ${sizes.map(
            size => html`
              <h3>${sizeName(size)}</h3>
              <section class="copyable">
                ${icons.map(
                  i => html`
                    <sl-icon
                      .name=${i}
                      .size=${size}
                      .label=${i}
                      title=${i}
                      @click=${async () => await copyIconName(i)}></sl-icon>
                  `
                )}
              </section>
              <div>size: <span class="icon-size"></span></div>
            `
          )}
        </div>
      </div>

      <h3>Icon based on text size</h3>
      <p>
        <sl-icon name="info"></sl-icon> This icon is based on the text size and scales when
        text-only zoom is used. The minimum size of the icon however is defined by the size set on
        the icon (or md by default). It can never get smaller than the indicated size.
      </p>
    `;
  }
} satisfies Meta<Props>;

type Story = StoryObj<Props>;

export const Basic: Story = {};
export const SizeInheritance: Story = {
  args: {
    headingSize: 28
  },
  argTypes: {
    headingSize: {
      control: { type: 'range', min: 14, max: 64, step: 1 }
    }
  },
  render: ({ headingSize }) => {
    return html`
      <style>
        .large-font::part(button) {
          font-size: ${headingSize}px;
        }
      </style>
      <p>
        When an explicit font size is set to the parent of the icon, or if a user uses (text) zoom
        in the browser the icon will use the maximum value of either the set icon size or 1cap of
        the current font-size.
      </p>
      <h1 style="font-size:${headingSize}px"><sl-icon name="info"> </sl-icon> Inheritance</h1>
      <sl-button class="large-font" variant="primary">
        <sl-icon name="info"></sl-icon> Agree
      </sl-button>
      <p>
        The icons above have no explicit size set, so they will default to the height of the
        <code>md</code> size icon. When the font-size (or zoom) is increased to the point where the
        <code>cap</code> size (the height of the capitals in the font) is larger than the 16px<sup
          >*</sup
        >
        of the <code>md</code>-icon the icon will become larger, to meet the size of
        <code>1cap</code>.
      </p>
      <p>
        You can of course still set the size (in this example XL) of the icon by using the size
        property, that will impact the minimum size of the icon; it will grow to be 1cap high when
        zoomed in or when the text size increases, as you can see in the example below.
      </p>
      <sl-button variant="primary" style="flex-direction:column;">
        <sl-icon name="info" size="2xl"></sl-icon>Agree
      </sl-button>
      <p>
        <small
          >* = 16px is at time of writing the size of the <code>md</code> icon in the Sanoma
          Learning theme.</small
        >
      </p>
    `;
  }
};

export const FlexContainer: Story = {
  render: () => {
    return html`
      <h2>Icons in a flex container</h2>
      <p>We need to make sure the icon keeps its size even when it's in a flex-container.</p>
      <div
        style="display: flex; inline-size: 50px; flex-wrap: nowrap; gap: 8px; border: 1px solid black; margin-bottom: 16px;">
        <sl-icon name="info"></sl-icon>
        <span style="white-space: nowrap">test 123</span>
      </div>
      <div
        style="font-size:48px; display: flex; inline-size: 50px; flex-wrap: nowrap; gap: 8px; border: 1px solid black;">
        <sl-icon name="info"></sl-icon>
        <span style="white-space: nowrap">test 123</span>
      </div>
    `;
  }
};

export const All: Story = {
  render: () => {
    const icons = Object.keys(window.SLDS?.icons || {});

    return html`
      <style>
        section {
          display: grid;
          grid-template-columns: repeat(auto-fill, var(--sl-size-new-icon-3xl));
          grid-auto-rows: var(--sl-size-new-icon-3xl);
          gap: 8px;
          justify-items: center;
        }
      </style>
      <section class="copyable">
        ${icons
          .filter(i => window.SLDS.icons[i].type !== 'RegisteredIcon')
          .map(i => html`<sl-icon .name=${i} size="2xl" .label=${i} title=${i}></sl-icon>`)}
      </section>
      <p>
        When switching themes while on this page it could be not all theme icons are loaded
        correctly, please refresh the page to make sure you are seeing the correct icons
      </p>
    `;
  }
};

export const AllIcons: Story = {
  render: () => {
    const icons = Object.keys(window.SLDS?.icons || {});

    return html`
      <style>
        section {
          display: grid;
          grid-template-columns: repeat(auto-fill, var(--sl-size-new-icon-3xl));
          grid-auto-rows: var(--sl-size-new-icon-3xl);
          gap: 8px;
          justify-items: center;
        }
        .copyable sl-icon {
          cursor: pointer;
        }
      </style>
      <h2>System and custom icons:</h2>
      <p>Click on the icon to copy the name</p>
      <section class="copyable">
        ${icons
          .filter(i => window.SLDS.icons[i].type !== 'RegisteredIcon')
          .map(
            i => html`
              <sl-icon
                .name=${i}
                size="2xl"
                .label=${i}
                title=${i}
                @click=${async () => await copyIconName(i)}></sl-icon>
            `
          )}
      </section>
      <p>
        When switching themes while on this page it could be not all theme icons are loaded
        correctly, please refresh the page to make sure you are seeing the correct icons
      </p>
    `;
  }
};
export const RegisterAdditionalIcons: Story = {
  render: () => {
    // load the entire FA library of a certain variant:
    Icon.register(...Object.values(far));

    // load a single icon:
    Icon.register(falPinata);
    Icon.register(falPinata);

    // load multiple icons at once:
    Icon.register(falPinata, fasPinata, fadNarwhal, fadrNarwhal);

    return html`
      <style>
        section {
          display: flex;
          gap: 8px;
        }
      </style>
      <h2>Icons added directly from FontAwesome:</h2>
      <section>
        <sl-icon name="fas-pinata"></sl-icon>
        <sl-icon name="far-pinata"></sl-icon>
        <sl-icon name="fal-pinata"></sl-icon>
        <sl-icon name="far-narwhal"></sl-icon>
        <sl-icon name="fad-narwhal"></sl-icon>
        <sl-icon name="fadr-narwhal"></sl-icon>
      </section>
      <h2>Referring to a non-existing icon:</h2>
      <p>When the icon is not yet registered, or you are using a wrong name</p>
      <section><sl-icon></sl-icon></section>
    `;
  }
};
