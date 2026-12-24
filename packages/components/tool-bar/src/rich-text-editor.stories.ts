import {
  faAlignCenter,
  faAlignLeft,
  faAlignRight,
  faBold,
  faItalic,
  faListOl,
  faListUl,
  faRotateLeft,
  faRotateRight,
  faStrikethrough,
  faUnderline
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
  faUnderline as fasUnderline
} from '@fortawesome/pro-solid-svg-icons';
import '@sl-design-system/button/register.js';
import { type Editor } from '@sl-design-system/editor';
import '@sl-design-system/editor/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/menu/register.js';
import '@sl-design-system/toggle-button/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { type CSSResultGroup, LitElement, type TemplateResult, css, html } from 'lit';
import { query } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { setBlockType, toggleMark } from 'prosemirror-commands';
import { redo, undo } from 'prosemirror-history';
import { liftListItem, wrapInList } from 'prosemirror-schema-list';
import { type Command, type EditorState, Plugin } from 'prosemirror-state';
import './register.js';

type Story = StoryObj;

Icon.register(
  faAlignCenter,
  faAlignLeft,
  faAlignRight,
  faBold,
  faItalic,
  faListOl,
  faListUl,
  faRotateLeft,
  faRotateRight,
  faStrikethrough,
  faUnderline,
  fasAlignCenter,
  fasAlignLeft,
  fasAlignRight,
  fasBold,
  fasItalic,
  fasListOl,
  fasListUl,
  fasStrikethrough,
  fasUnderline
);

const ALIGNMENTS = [
  { icon: 'align-left', label: 'Align left', value: 'left' },
  { icon: 'align-center', label: 'Align center', value: 'center' },
  { icon: 'align-right', label: 'Align right', value: 'right' }
];

const CONTENT = `
  <h2>The water cycle</h2>
  <p>Water is always on the move. The sun warms oceans and lakes, and some of that water <strong>evaporates</strong> into the air as vapour.</p>
  <p>High up, the vapour cools and turns into tiny drops. Together they form clouds.</p>
`;

const LISTS = [
  { icon: 'list-ul', label: 'Bulleted list', node: 'bulletList' },
  { icon: 'list-ol', label: 'Numbered list', node: 'orderedList' }
];

const MARKS = [
  { icon: 'bold', label: 'Bold', mark: 'strong' },
  { icon: 'italic', label: 'Italic', mark: 'em' },
  { icon: 'underline', label: 'Underline', mark: 'underline' },
  { icon: 'strikethrough', label: 'Strikethrough', mark: 'strikethrough' }
];

const TEXT_STYLES = [
  { label: 'Paragraph', level: 0 },
  { label: 'Heading', level: 2 },
  { label: 'Subheading', level: 3 }
];

const align =
  (alignment: string): Command =>
  (state, dispatch) => {
    const { from, to } = state.selection,
      { tr } = state;

    state.doc.nodesBetween(from, to, (node, pos) => {
      if (node.isTextblock && 'style' in node.attrs) {
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, style: `text-align: ${alignment}` });
      }
    });

    dispatch?.(tr);

    return true;
  };

const getAlignment = ({ selection }: EditorState): string =>
  /text-align:\s*(\w+)/.exec(String(selection.$from.parent.attrs.style))?.[1] ?? 'left';

const getList = ({ selection: { $from } }: EditorState): string | undefined =>
  $from.depth > 1 ? $from.node(-2)?.type.name : undefined;

const isMarkActive = (
  { doc, schema, selection, storedMarks }: EditorState,
  mark: string
): boolean => {
  const { $from, empty, from, to } = selection,
    type = schema.marks[mark];

  return empty ? !!type.isInSet(storedMarks ?? $from.marks()) : doc.rangeHasMark(from, to, type);
};

class RichTextEditorExample extends LitElement {
  static override styles: CSSResultGroup = css`
    :host {
      border: var(--sl-size-borderWidth-default) solid var(--sl-color-border-input);
      border-radius: var(--sl-size-borderRadius-lg);
      display: block;
      max-inline-size: 100%;
      min-inline-size: 200px;
      overflow: hidden;
      resize: horizontal;
    }

    sl-tool-bar {
      border-block-end: var(--sl-size-borderWidth-default) solid var(--sl-color-border-plain);
      padding: var(--sl-size-050);
    }

    sl-editor {
      border: 0;
      border-radius: 0;
      min-block-size: 200px;
      outline-offset: calc(-1 * var(--sl-size-borderWidth-focusRing));
      padding: var(--sl-size-100);
    }

    .text-style {
      min-inline-size: 10ch;
      text-align: start;
    }
  `;

  /** Update the tool bar whenever the content or selection in the editor changes. */
  #plugins = [new Plugin({ view: () => ({ update: () => this.requestUpdate() }) })];

  @query('sl-editor') editor?: Editor;

  override firstUpdated(): void {
    // Render again now that the editor has a state.
    void this.editor?.updateComplete.then(() => this.requestUpdate());
  }

  override render(): TemplateResult {
    const state = this.editor?.view?.state,
      alignment = state ? getAlignment(state) : 'left',
      list = state ? getList(state) : undefined,
      level = Number(state?.selection.$from.parent.attrs.level ?? 0),
      textStyle = TEXT_STYLES.find(style => style.level === level) ?? TEXT_STYLES[0];

    return html`
      <sl-tool-bar @mousedown=${this.#onMousedown} aria-label="Text editor" fill="ghost">
        <sl-tool-bar-group label="History">
          <sl-button @click=${() => this.#run(undo)} aria-label="Undo">
            <sl-icon name="far-rotate-left"></sl-icon>
          </sl-button>
          <sl-button @click=${() => this.#run(redo)} aria-label="Redo">
            <sl-icon name="far-rotate-right"></sl-icon>
          </sl-button>
        </sl-tool-bar-group>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-tool-bar-group label="Text style">
          <sl-menu-button aria-label=${`Text style: ${textStyle.label}`}>
            <span class="text-style" slot="button">${textStyle.label}</span>
            ${TEXT_STYLES.map(
              style => html`
                <sl-menu-item @click=${() => this.#setTextStyle(style.level)}>
                  ${style.label}
                </sl-menu-item>
              `
            )}
          </sl-menu-button>
        </sl-tool-bar-group>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-tool-bar-group label="Formatting" selects="multiple">
          ${MARKS.map(({ icon, label, mark }) =>
            this.renderToggle(icon, label, !!state && isMarkActive(state, mark), () =>
              this.#run(toggleMark(this.editor!.view!.state.schema.marks[mark]))
            )
          )}
        </sl-tool-bar-group>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-tool-bar-group label="Alignment" selects="single">
          ${ALIGNMENTS.map(({ icon, label, value }) =>
            this.renderToggle(icon, label, alignment === value, () => this.#run(align(value)))
          )}
        </sl-tool-bar-group>

        <sl-tool-bar-divider></sl-tool-bar-divider>

        <sl-tool-bar-group label="Lists" selects="multiple">
          ${LISTS.map(({ icon, label, node }) =>
            this.renderToggle(icon, label, list === node, () => this.#toggleList(node))
          )}
        </sl-tool-bar-group>
      </sl-tool-bar>

      <sl-editor
        .plugins=${this.#plugins}
        .value=${CONTENT}
        aria-label="Lesson introduction"></sl-editor>
    `;
  }

  renderToggle(
    icon: string,
    label: string,
    pressed: boolean,
    onToggle: () => void
  ): TemplateResult {
    return html`
      <sl-toggle-button .pressed=${live(pressed)} @sl-toggle=${onToggle} aria-label=${label}>
        <sl-icon name="far-${icon}" slot="default"></sl-icon>
        <sl-icon name="fas-${icon}" slot="pressed"></sl-icon>
      </sl-toggle-button>
    `;
  }

  /** Keep the focus in the text when using the mouse. */
  #onMousedown(event: Event): void {
    event.preventDefault();
  }

  #run(command: Command): void {
    const view = this.editor?.view;

    if (view) {
      command(view.state, view.dispatch.bind(view), view);
      this.requestUpdate();
    }
  }

  #setTextStyle(level: number): void {
    const { heading, paragraph } = this.editor!.view!.state.schema.nodes;

    this.#run(level ? setBlockType(heading, { level }) : setBlockType(paragraph));
  }

  #toggleList(node: string): void {
    const { state } = this.editor!.view!,
      { nodes } = state.schema,
      current = getList(state);

    if (current === 'bulletList' || current === 'orderedList') {
      this.#run(liftListItem(nodes.listItem));
    }

    if (current !== node) {
      this.#run(wrapInList(nodes[node]));
    }
  }
}

try {
  customElements.define('rich-text-editor-example', RichTextEditorExample);
} catch {
  /* empty */
}

export default {
  title: 'Actions/Tool bar/Rich text editor'
} satisfies Meta;

export const RichTextEditor: Story = {
  render: () => html`
    <p>
      Use Tab to move between the groups in the tool bar and the left and right arrow keys to move
      within a group. Resize the editor to see the groups move to the overflow menu.
    </p>
    <rich-text-editor-example></rich-text-editor-example>
  `
};
