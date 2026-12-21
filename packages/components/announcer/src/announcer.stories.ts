import '@sl-design-system/button/register.js';
import { EventEmitter } from '@sl-design-system/shared';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { announce } from './announce.js';
import { Announcer, SlAnnounceEvent } from './announcer.js';
import './register.js';

type Props = Announcer;
type Story = StoryObj<Props>;

let counter = 0;
export default {
  title: 'Utilities/Announcer',
  tags: ['deprecated'],
  args: {},
  argTypes: {},
  render: () => {
    const sendWithEvent = (): void => {
      const liveEvent = new EventEmitter<SlAnnounceEvent>(document.body, 'sl-announce');
      liveEvent.emit({ message: `This is sent with an event ${counter++}` });
    };
    const sendWithFunction = (): void => {
      announce(`This is sent with the API-function ${counter++}`, 'assertive');
    };
    return html`
      <p>
        <strong>Deprecated:</strong> use
        <a href="https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify"
          ><code>document.ariaNotify()</code></a
        >
        instead.
      </p>
      <sl-announcer></sl-announcer>
      <sl-button @click=${sendWithEvent}>Event, polite</sl-button>
      <sl-button @click=${sendWithFunction}>Function, assertive</sl-button>
    `;
  }
} satisfies Meta<Props>;

export const Basic: Story = {};
