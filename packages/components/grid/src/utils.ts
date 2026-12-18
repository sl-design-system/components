import { Select } from '@sl-design-system/select';
import { type Grid } from './grid.js';

/** The select implementations the browser supports: the native select and/or the custom fallback. */
export const selectImplementations = Select.native ? ['native', 'fallback'] : ['fallback'];

export function waitForGridToRenderData(grid: Grid): Promise<void> {
  return new Promise(resolve => {
    const checkForTd = () => {
      if (grid.renderRoot.querySelector('td')) {
        resolve();
      } else {
        setTimeout(checkForTd, 10);
      }
    };

    checkForTd();
  });
}

export function waitForAriaForwarding(): Promise<void> {
  return new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}

/** The element of the select that gets the focus: the native select or the fallback button. */
export function getSelectControl(select: Select): HTMLElement {
  return select.nativeSelect ?? select.button!;
}

export function isSelectOpen(select: Select): boolean {
  return select.nativeSelect
    ? select.nativeSelect.matches(':open')
    : !!select.listbox?.matches(':popover-open');
}
