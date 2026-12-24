import { type ScopedElementsMap } from '@open-wc/scoped-elements/lit-element.js';
import { type IconDefinition } from '@sl-design-system/icon';
import { type TemplateResult } from 'lit';
import { type InputRule } from 'prosemirror-inputrules';
import { type MarkSpec, type NodeSpec, type Schema } from 'prosemirror-model';
import { type Command, type Plugin } from 'prosemirror-state';
import { type EditorProps } from 'prosemirror-view';
import { type EditorMarks, type EditorNodes } from '../schema.js';
import { type ToolbarItem } from '../toolbar.js';
import { type RichTextEditorFeature } from './index.js';

/** What a feature can use of the editor it is part of. */
export interface EditorFeatureContext {
  /** The schema of the editor, with the nodes and marks of all its features. */
  schema: Schema<EditorNodes, EditorMarks>;
  /** Creates an element with the editor's own registry; see {@link EditorFeature.scopedElements}. */
  createElement<K extends keyof HTMLElementTagNameMap>(name: K): HTMLElementTagNameMap[K];
  /** Whether the user can change the text right now. */
  isEditable(): boolean;
}

/** An editor feature that is not part of the default set, with everything it adds to the editor. */
export interface EditorFeature {
  name: RichTextEditorFeature;
  /** The icons the feature needs. */
  icons?: IconDefinition[];
  /** Marks to add to the schema. */
  marks?: Partial<Record<EditorMarks, MarkSpec>>;
  /** Nodes to add to the schema. */
  nodes?: Partial<Record<EditorNodes, NodeSpec>>;
  /** Custom elements the feature renders. They are added to the editor's own registry. */
  scopedElements?: ScopedElementsMap;
  /** Rules that change what the user types, such as markdown shortcuts. */
  inputRules?(context: EditorFeatureContext): InputRule[];
  /** Keyboard shortcuts. These go before the shortcuts of the editor itself. */
  keymap?(context: EditorFeatureContext): Record<string, Command>;
  /** Views for the nodes the feature adds. */
  nodeViews?(context: EditorFeatureContext): NonNullable<EditorProps['nodeViews']>;
  /** Additional ProseMirror plugins. */
  plugins?(context: EditorFeatureContext): Plugin[];
  /** Renders something at the end of the footer. */
  renderFooter?(info: { characterCount: number; maxLength?: number }): TemplateResult;
  /** Buttons for the toolbar. They go after the other buttons of the same type in their group. */
  toolbarItems?(context: EditorFeatureContext): ToolbarItem[];
}
