import { faCode } from '@fortawesome/pro-regular-svg-icons';
import { faCode as fasCode } from '@fortawesome/pro-solid-svg-icons';
import { msg } from '@lit/localize';
import { type IconDefinition } from '@sl-design-system/icon';
import { toggleMark } from 'prosemirror-commands';
import { marks } from '../schema.js';
import { MOD_KEY, createMarkItem } from '../toolbar.js';
import { type EditorFeature } from './feature.js';

/** Inline code. */
export const codeFeature: EditorFeature = {
  name: 'code',
  icons: [faCode, fasCode] as IconDefinition[],
  marks: { code: marks.code },
  keymap: ({ schema }) => ({ 'Mod-e': toggleMark(schema.marks.code) }),
  toolbarItems: ({ schema }) => [
    createMarkItem({
      id: 'code',
      icon: 'code',
      label: msg('Inline code', { id: 'sl.richTextEditor.code' }),
      shortcut: `${MOD_KEY}+E`,
      type: schema.marks.code
    })
  ]
};
