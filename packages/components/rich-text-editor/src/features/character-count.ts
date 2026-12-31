import { msg, str } from '@lit/localize';
import { getPluralCategory } from '@sl-design-system/shared';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { html } from 'lit';
import { Plugin } from 'prosemirror-state';
import { hasMaxLength } from '../utils.js';
import { type EditorFeature } from './feature.js';

type CountState = 'default' | 'caution' | 'danger';

/** The same states as in `sl-text-area`: caution starts when 10% or less is left. */
const getCountState = (count: number, maxLength?: number): CountState => {
  if (!hasMaxLength(maxLength) || maxLength - count > maxLength * 0.1) {
    return 'default';
  }

  return count > maxLength ? 'danger' : 'caution';
};

/** These texts are shared with `sl-text-area`. */
const getCountText = (count: number, maxLength: number): string => {
  const remaining = maxLength - count;

  if (remaining < 0) {
    const over = -remaining;

    switch (getPluralCategory(over)) {
      case 'one':
        return msg(str`${over} character too many`, { id: 'sl.textArea.charCountTooMany_one' });
      case 'few':
        return msg(str`${over} characters too many`, { id: 'sl.textArea.charCountTooMany_few' });
      default:
        return msg(str`${over} characters too many`, { id: 'sl.textArea.charCountTooMany_other' });
    }
  }

  switch (getPluralCategory(remaining)) {
    case 'one':
      return msg(str`${remaining} character remaining`, {
        id: 'sl.textArea.charCountRemaining_one'
      });
    case 'few':
      return msg(str`${remaining} characters remaining`, {
        id: 'sl.textArea.charCountRemaining_few'
      });
    default:
      return msg(str`${remaining} characters remaining`, {
        id: 'sl.textArea.charCountRemaining_other'
      });
  }
};

/**
 * Shows the number of characters in the footer. A screen reader only hears about it when the user
 * gets close to the maximum, goes over it or gets back under it; not after each key.
 */
export const characterCountFeature: EditorFeature = {
  name: 'character-count',
  plugins: ({ editor }) => [
    new Plugin({
      view: () => {
        let timer: ReturnType<typeof setTimeout> | undefined;

        return {
          destroy: () => clearTimeout(timer),
          update: (view, previous) => {
            const { maxLength } = editor,
              count = view.state.doc.textContent.length;

            if (
              hasMaxLength(maxLength) &&
              view.hasFocus() &&
              getCountState(count, maxLength) !==
                getCountState(previous.doc.textContent.length, maxLength)
            ) {
              clearTimeout(timer);
              timer = ariaNotify(() => getCountText(view.state.doc.textContent.length, maxLength));
            }
          }
        };
      }
    })
  ],
  renderFooter: ({ characterCount, maxLength }) => html`
    <span class="count"
      >${hasMaxLength(maxLength) ? `${characterCount} / ${maxLength}` : characterCount}</span
    >
  `
};
