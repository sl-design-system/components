import { type ScopedElementsMap } from '@open-wc/scoped-elements/lit-element.js';
import { type IconDefinition } from '@sl-design-system/icon';
import { type TemplateResult } from 'lit';
import { type InputRule } from 'prosemirror-inputrules';
import { type MarkSpec, type NodeSpec, type Schema } from 'prosemirror-model';
import { type Command, type Plugin } from 'prosemirror-state';
import { type EditorProps } from 'prosemirror-view';
import { type RichTextEditor } from '../rich-text-editor.js';
import { type ToolbarItem } from '../toolbar.js';

/** What a feature can use of the editor it is part of. */
export interface EditorFeatureContext<O extends object = object> {
  /** The editor itself. */
  editor: RichTextEditor;
  /** The options of the feature: its defaults, with what `configure()` changed. */
  options: O;
  /** The schema of the editor, with the nodes and marks of all its features. */
  schema: Schema;
  /** Creates an element with the editor's own registry; see {@link EditorFeature.scopedElements}. */
  createElement<K extends keyof HTMLElementTagNameMap>(name: K): HTMLElementTagNameMap[K];
  /** The toolbar, when it is docked above the on-screen keyboard. */
  getDockedToolbar(): HTMLElement | undefined;
  /** Whether the editor is disabled, by itself or by a `<fieldset>` around it. */
  isDisabled(): boolean;
  /** Whether the user can change the text right now. */
  isEditable(): boolean;
  /**
   * Shows a short text in the footer, if there is a footer. Announce it separately. An empty text
   * only removes the text of this feature.
   */
  setStatus(status: string): void;
}

/** An editor feature that is not part of the default set, with everything it adds to the editor. */
export interface EditorFeature<O extends object = object> {
  /** The name to use in the `features` of an editor, in kebab-case. */
  name: string;
  /** The default options. */
  defaults?: O;
  /**
   * Decides which feature gets a key press first; the highest goes first.
   *
   * @default 0
   */
  priority?: number;
  /** The icons the feature needs. */
  icons?: IconDefinition[];
  /** Marks to add to the schema. */
  marks?: Record<string, MarkSpec>;
  /** Nodes to add to the schema. */
  nodes?: Record<string, NodeSpec>;
  /** Custom elements the feature renders. They are added to the editor's own registry. */
  scopedElements?: ScopedElementsMap;
  /** Styles for what the feature adds to the text. The text is in light DOM, so scope them. */
  styles?: CSSStyleSheet;
  /** Rules that change what the user types, such as markdown shortcuts. */
  inputRules?(context: EditorFeatureContext<O>): InputRule[];
  /** Keyboard shortcuts. These go before the shortcuts of the editor itself. */
  keymap?(context: EditorFeatureContext<O>): Record<string, Command>;
  /**
   * Completes HTML that is set as the value, before the editor reads it. Use this for what has to
   * stay the same when the editor reads that HTML again, such as generated ids. This is only called
   * while the user can change the text.
   */
  completeContent?(content: DocumentFragment): void;
  /** Views for the nodes the feature adds. */
  nodeViews?(context: EditorFeatureContext<O>): NonNullable<EditorProps['nodeViews']>;
  /** Additional ProseMirror plugins. */
  plugins?(context: EditorFeatureContext<O>): Plugin[];
  /** Renders something at the end of the footer. */
  renderFooter?(info: { characterCount: number; maxLength?: number }): TemplateResult;
  /** Buttons for the toolbar. They go after the other buttons of the same type in their group. */
  toolbarItems?(context: EditorFeatureContext<O>): ToolbarItem[];
}

/** A feature with options that can be changed. */
export interface ConfigurableFeature<O extends object = object> extends EditorFeature<O> {
  /** Returns the same feature with other options; options you leave out stay the same. */
  configure(options: Partial<O>): ConfigurableFeature<O>;
}

/**
 * Defines a feature that can be used in an editor, either by name after `RichTextEditor.register()`
 * or directly in its `features` property.
 */
export const defineFeature = <O extends object = object>(
  feature: EditorFeature<O>
): ConfigurableFeature<O> => ({
  ...feature,
  configure: options =>
    defineFeature({ ...feature, defaults: { ...feature.defaults, ...options } as O })
});
