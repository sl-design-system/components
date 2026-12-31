import { AllSelection, type Command, type EditorState, type Transaction } from 'prosemirror-state';
import { createContentNode } from './utils.js';

export type DispatchFn = (tr: Transaction) => void;

/** Marks a transaction that sets the whole value from code, rather than an edit by the user. */
export const SET_HTML_META = 'setHTML';

export const setHTML =
  (content: string): Command =>
  (state: EditorState, dispatch?: DispatchFn): boolean => {
    dispatch?.(
      state.tr
        .setSelection(new AllSelection(state.doc))
        .replaceSelectionWith(createContentNode(state.schema, content))
        .setMeta(SET_HTML_META, true)
        // Undo is for what the user did.
        .setMeta('addToHistory', false)
    );

    return true;
  };
