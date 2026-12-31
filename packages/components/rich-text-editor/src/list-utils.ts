import { type NodeType } from 'prosemirror-model';
import { splitListItem } from 'prosemirror-schema-list';
import { type EditorState } from 'prosemirror-state';
import { type DispatchFn } from './commands.js';

export const splitListItemKeepMarks =
  (itemType: NodeType) =>
  (state: EditorState, dispatch?: DispatchFn): boolean => {
    // see https://github.com/ProseMirror/prosemirror-commands/blob/master/src/commands.js#L321-L327
    return splitListItem(itemType)(state, tr => {
      const marks =
        state.storedMarks || (state.selection.$to.parentOffset && state.selection.$from.marks());

      if (marks) {
        tr.ensureMarks(marks);
      }

      if (dispatch) {
        dispatch(tr);
      }
    });
  };
