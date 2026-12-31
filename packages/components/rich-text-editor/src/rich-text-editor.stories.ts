import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import '@sl-design-system/form/register.js';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import './register.js';
import preview from '#storybook/preview.js';
import { type ChecklistTicks, checklist } from './features/checklist.js';
import { mentions } from './features/mentions.js';
import { type RichTextEditor } from './rich-text-editor.js';

type Props = Partial<
  Pick<
    RichTextEditor,
    | 'disabled'
    | 'features'
    | 'maxLength'
    | 'placeholder'
    | 'readonly'
    | 'required'
    | 'rows'
    | 'value'
  >
> & {
  footer?: string;
  hint?: string;
  label?: string;
};

const lesson = `
  <h2>Photosynthesis in three steps</h2>
  <p>Plants turn <strong>light energy</strong> into chemical energy. Read <a href="https://example.com/chapter-4-2">chapter 4.2</a> before class and note <em>where</em> each step happens.</p>
  <ul>
    <li><p>Light absorption in the chlorophyll</p></li>
    <li><p>Splitting water, releasing oxygen</p></li>
    <li><p>Building glucose in the Calvin cycle</p></li>
  </ul>
  <blockquote><p>Tip: type <code>- </code> or <code>1. </code> to start a list.</p></blockquote>
`;

const steps = `
  <h2>Before Thursday</h2>
  <p>Work through these in order. Ask in the class chat if you get stuck.</p>
  <ul data-type="task-list">
    <li data-task="a" data-checked="true"><p>Read chapter 4.2</p></li>
    <li data-task="b" data-checked="true"><p>Watch the leaf experiment video</p></li>
    <li data-task="c" data-checked="false">
      <p>Answer questions 1–5</p>
      <ul data-type="task-list">
        <li data-task="d" data-checked="false"><p>Explain where oxygen comes from</p></li>
        <li data-task="e" data-checked="false"><p>Draw the Calvin cycle</p></li>
      </ul>
    </li>
    <li data-task="f" data-checked="false"><p>Upload your answers</p></li>
  </ul>
`;

const ticks: ChecklistTicks = { a: true, b: false };

/** Remembers the ticks until the page reloads. */
const checklistWithProgress = checklist.configure({
  progress: {
    load: () => ticks,
    save: ({ checked, id }) => {
      ticks[id] = checked;
    }
  }
});

const checklistWithError = checklist.configure({
  progress: {
    load: () => ({}),
    save: async () => {
      await new Promise(resolve => setTimeout(resolve, 500));
      throw new Error('Offline');
    }
  }
});

const people = [
  { id: 'u_1', name: 'Sanne de Vries', description: 'Teacher · Biology' },
  { id: 'u_2', name: 'Samir Haddad', description: 'Teacher · Chemistry' },
  { id: 'u_3', name: 'Sara Mulder', description: 'Lab assistant' },
  { id: 'u_4', name: 'Noor Jansen', description: 'Lab assistant' },
  { id: 'u_5', name: 'Tom Bakker', description: 'Teacher · Physics' },
  { id: 'u_6', name: 'Daan Visser', description: 'Team lead' }
];

const mentionPeople = mentions.configure({
  // Pretends to be a server
  source: async query => {
    await new Promise(resolve => setTimeout(resolve, 100));

    return people
      .filter(({ name }) => ` ${name}`.toLowerCase().includes(` ${query.toLowerCase()}`))
      .slice(0, 5);
  }
});

const meta = preview.type<{ args: Props }>().meta({
  title: 'Form/Rich text editor',
  tags: ['draft'],
  args: {
    disabled: false,
    label: 'Lesson description',
    readonly: false,
    required: false
  },
  argTypes: {
    features: { control: 'text' },
    maxLength: { control: 'number' },
    placeholder: { control: 'text' },
    rows: { control: 'number' }
  },
  render: ({
    disabled,
    features,
    footer,
    hint,
    label,
    maxLength,
    placeholder,
    readonly,
    required,
    rows,
    value
  }) => {
    const onClick = (event: Event & { target: HTMLElement }): void => {
      event.target.closest('sl-form')?.reportValidity();
    };

    return html`
      <style>
        sl-form {
          max-inline-size: 720px;
        }
      </style>
      <sl-form>
        <sl-form-field .hint=${hint} .label=${label}>
          <sl-rich-text-editor
            .features=${features}
            .value=${value}
            ?disabled=${disabled}
            ?readonly=${readonly}
            ?required=${required}
            maxlength=${ifDefined(maxLength)}
            placeholder=${ifDefined(placeholder)}
            rows=${ifDefined(rows)}>
            ${footer ? html`<span slot="footer">${footer}</span>` : ''}
          </sl-rich-text-editor>
        </sl-form-field>
        <sl-button-bar>
          <sl-button @click=${onClick}>Report validity</sl-button>
        </sl-button-bar>
      </sl-form>
    `;
  }
});

export const Basic = meta.story({
  args: {
    features: 'default code character-count',
    footer: 'Markdown shortcuts on · Ctrl/⌘ + K for links',
    hint: 'Students see this above the assignment.',
    maxLength: 2000,
    required: true,
    value: lesson
  }
});

export const Mobile = Basic.extend({
  globals: {
    viewport: {
      value: 'mobile',
      isRotated: false
    }
  }
});

export const Checklist = meta.story({
  args: {
    features: ['default', checklist],
    footer: 'Type [] to start a checklist',
    label: 'Assignment steps',
    value: steps
  }
});

/** A student ticks the steps of a read-only assignment; the value doesn't change. */
export const ChecklistProgress = meta.story({
  args: {
    features: ['default', checklistWithProgress],
    label: 'Assignment steps',
    readonly: true,
    value: steps
  }
});

/** Saving a tick fails here, so the item goes back to how it was. */
export const ChecklistProgressError = meta.story({
  args: {
    features: ['default', checklistWithError],
    label: 'Assignment steps',
    readonly: true,
    value: steps
  }
});

export const Mentions = meta.story({
  args: {
    features: ['default', mentionPeople],
    footer: 'Type @ to mention someone',
    label: 'Note to colleagues',
    value:
      '<p>The leaf experiment moves to Thursday. <span data-mention="u_4">@Noor Jansen</span> has booked the lab.</p><p>Can you bring the worksheets?</p>'
  }
});

/** The badges for the reader and for a deleted account, as an app sets them when showing a text. */
export const MentionStates = meta.story({
  args: {
    features: ['default', mentionPeople],
    label: 'Note to colleagues',
    readonly: true,
    value:
      '<p>Thanks <span data-mention="u_4">@Noor Jansen</span>, <span data-mention="u_5" data-self>@Tom Bakker</span> and <span data-mention="u_9" data-deleted>@Lisa Smit</span>.</p>'
  }
});

export const Placeholder = meta.story({
  args: {
    label: 'Feedback for student',
    placeholder: 'Write your feedback…'
  }
});

export const Invalid = meta.story({
  args: {
    hint: 'Feedback is required before you can return the work.',
    label: 'Feedback for student',
    required: true
  },
  play: async ({ canvasElement }) => {
    const editor = canvasElement.querySelector<RichTextEditor>('sl-rich-text-editor');

    await editor?.updateComplete;
    requestAnimationFrame(() => canvasElement.querySelector('sl-form')?.reportValidity());
  }
});

export const Disabled = meta.story({
  args: {
    disabled: true,
    label: 'Feedback for student',
    value: '<p>Nice structure in your argument.</p>'
  }
});

export const Readonly = meta.story({
  args: {
    label: 'Feedback for student',
    readonly: true,
    value: '<p>Nice structure in your argument. Next time cite a source.</p>'
  }
});

export const Minimal = meta.story({
  args: {
    features: 'bold italic link history',
    label: 'Note for yourself',
    placeholder: 'Add a note…',
    rows: 3
  }
});
