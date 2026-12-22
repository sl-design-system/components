import { type VirtualizerHostElement, virtualizerRef } from '@lit-labs/virtualizer/virtualize.js';
import { type Button } from '@sl-design-system/button';
import { ArrayListDataSource } from '@sl-design-system/data-source';
import { MenuButton, MenuItem } from '@sl-design-system/menu';
import { Select } from '@sl-design-system/select';
import { type TextField } from '@sl-design-system/text-field';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html, nothing } from 'lit';
import { describe, expect, it, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { type Grid } from './grid.js';
import './register.js';
import { waitForGridToRenderData } from './utils.js';

async function tab(options?: { shift?: boolean }): Promise<void> {
  // WebKit on macOS skips ordinary buttons with Tab by default. Option+Tab includes
  // all controls, matching Safari's full keyboard navigation setting.
  if (server.browser === 'webkit' && server.platform === 'darwin') {
    await userEvent.keyboard(
      options?.shift ? '{Alt>}{Shift>}{Tab}{/Shift}{/Alt}' : '{Alt>}{Tab}{/Alt}'
    );
  } else {
    await userEvent.tab(options);
  }
}

async function mount(
  count = 2
): Promise<{ grid: Grid; items: Array<{ name: string; note: string }> }> {
  const items = Array.from({ length: count }, (_, index) => ({
    name: `Item ${index + 1}`,
    note: 'Original'
  }));

  const wrapper = await fixture<HTMLDivElement>(html`
    <div>
      <button id="before">Before</button>
      <div id="scroller" style="max-block-size: 260px; overflow: auto">
        <sl-grid aria-label="Items" arrow-navigation keyboard-page-size="5" .items=${items}>
          <sl-grid-column path="name" width="140"></sl-grid-column>
          <sl-grid-text-field-column path="note" width="160"></sl-grid-text-field-column>
          <sl-grid-column
            header="Actions"
            width="260"
            .renderer=${() => html`
              <button type="button" disabled>Unavailable</button>
              <button type="button">Open</button>
              <a href="#more">More</a>
            `}></sl-grid-column>
        </sl-grid>
      </div>
      <button id="after">After</button>
    </div>
  `);

  const grid = wrapper.querySelector('sl-grid')!;
  await waitForGridToRenderData(grid);
  wrapper.querySelector<HTMLButtonElement>('#before')!.focus();

  return { grid, items };
}

describe('sl-grid arrow navigation', () => {
  it.each(['top', 'bottom'] as const)(
    'should include %s grand totals in row numbering and keyboard navigation',
    async position => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="before">Before</button>
          <sl-grid
            arrow-navigation
            grand-totals-menu
            grand-totals-position=${position}
            .items=${[{ present: true }, { present: false }]}>
            <sl-grid-column path="present" grand-totals-type="boolean"></sl-grid-column>
          </sl-grid>
          <button id="after">After</button>
        </div>
      `);
      const grid = wrapper.querySelector<Grid>('sl-grid')!;

      await waitForGridToRenderData(grid);

      const total = grid.renderRoot.querySelector<HTMLTableRowElement>(
        'tr[part~="grand-totals-row"]'
      )!;

      expect(grid.table.getAttribute('aria-rowcount')).toBe('4');
      expect(total.getAttribute('aria-rowindex')).toBe(position === 'top' ? '2' : '4');
      expect(total.cells[0].getAttribute('role')).toBe('gridcell');

      await expect.poll(() => grid.thead.rows[0].cells[0].tabIndex).toBe(0);
      await expect
        .poll(() => getComputedStyle(grid.thead.rows[0].cells[0]).visibility)
        .toBe('visible');
      grid.thead.rows[0].cells[0].focus();
      await userEvent.keyboard(position === 'top' ? '{ArrowDown}' : '{Control>}{End}{/Control}');

      await expect.poll(() => grid.shadowRoot!.activeElement?.closest('tr')).toBe(total);

      await userEvent.keyboard('{Enter}');

      const menu = total.querySelector<MenuButton>('sl-menu-button')!;
      await expect.poll(() => menu.shadowRoot?.querySelector('sl-menu:popover-open')).toBeTruthy();

      await userEvent.keyboard('{Escape}');
      await expect.poll(() => menu.shadowRoot?.querySelector('sl-menu:popover-open')).toBeFalsy();
      await userEvent.keyboard(position === 'top' ? '{ArrowDown}' : '{ArrowUp}');
      await expect
        .poll(() => grid.shadowRoot!.activeElement?.closest('tr')?.parentElement)
        .toBe(grid.tbody);
    }
  );

  it.each([
    { editable: '', tabIndex: undefined },
    { editable: 'plaintext-only', tabIndex: undefined },
    { editable: '', tabIndex: 0 },
    { editable: 'plaintext-only', tabIndex: 0 }
  ])(
    'should manage contenteditable="$editable" with tabindex=$tabIndex',
    async ({ editable, tabIndex }) => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="before" type="button">Before</button>
          <sl-grid arrow-navigation .items=${[{}]}>
            <sl-grid-column
              header="Note"
              width="240"
              .renderer=${() => html`
                <div contenteditable=${editable} tabindex=${tabIndex ?? nothing}>Note</div>
              `}></sl-grid-column>
          </sl-grid>
          <button id="after" type="button">After</button>
        </div>
      `);

      const grid = wrapper.querySelector<Grid>('sl-grid')!;
      await waitForGridToRenderData(grid);

      const editor = grid.tbody.querySelector<HTMLElement>('[contenteditable]')!;

      wrapper.querySelector<HTMLButtonElement>('#before')!.focus();

      await tab();
      await userEvent.keyboard('{ArrowDown}');

      const entry = grid.shadowRoot!.activeElement;

      expect(entry?.hasAttribute('data-grid-access')).toBe(true);
      expect(editor.tabIndex).toBe(-1);

      await userEvent.keyboard('{Enter}');

      expect(grid.shadowRoot!.activeElement).toBe(editor);

      editor.ownerDocument.getSelection()!.collapse(editor.firstChild, 4);

      await userEvent.keyboard('{ArrowLeft}X');

      expect(editor.textContent).toBe('NotXe');
      expect(grid.shadowRoot!.activeElement).toBe(editor);

      await tab();
      await tab({ shift: true });

      expect(grid.shadowRoot!.activeElement).toBe(editor);

      await userEvent.keyboard('{Escape}');

      expect(grid.shadowRoot!.activeElement).toBe(entry);

      await tab();

      expect(document.activeElement?.id).toBe('after');
    }
  );

  it('should keep an initially disabled select reachable after enabling and restore its current tabindex', async () => {
    const grid = await fixture<Grid>(html`
      <sl-grid arrow-navigation .items=${[{}]}>
        <sl-grid-column
          header="Status"
          width="240"
          .scopedElements=${{ 'sl-select': Select }}
          .renderer=${() => html`<sl-select disabled aria-label="Status"></sl-select>`}>
        </sl-grid-column>
      </sl-grid>
    `);

    await waitForGridToRenderData(grid);

    const select = grid.tbody.querySelector('sl-select')!;
    await select.updateComplete;

    const entry = grid.tbody.querySelector<Button>('[data-grid-access]')!;
    await entry.updateComplete;

    await expect.poll(() => entry.button.ariaDisabled).toBe('true');

    select.disabled = false;
    await select.updateComplete;

    await expect.poll(() => entry.button.ariaDisabled).toBeNull();

    entry.focus();

    await userEvent.keyboard('{Enter}');

    expect(grid.shadowRoot!.activeElement).toBe(select.button);

    await userEvent.keyboard('{Escape}');

    grid.arrowNavigation = false;
    await grid.updateComplete;

    expect(select.button.tabIndex).toBe(0);
    expect(grid.tbody.querySelector('[data-grid-access]')).toBeNull();
  });

  it('should forward the grid label to the table and update it through the ARIA mixin', async () => {
    const { grid } = await mount();

    await expect.poll(() => grid.table.ariaLabel).toBe('Items');

    grid.setAttribute('aria-label', 'Student notes');

    await expect.poll(() => grid.table.ariaLabel).toBe('Student notes');

    grid.requestUpdate();
    await grid.updateComplete;

    expect(grid.table.ariaLabel).toBe('Student notes');
  });

  it('should bound keyboard paging to the current data page without changing its configured step', async () => {
    const dataSource = new ArrayListDataSource(
      Array.from({ length: 60 }, (_, index) => ({
        name: `Student ${index + 1}`,
        status: 'Complete'
      })),
      { pagination: true, pageSize: 5 }
    );

    const grid = await fixture<Grid>(html`
      <sl-grid arrow-navigation .dataSource=${dataSource}>
        <sl-grid-column path="name" width="160"></sl-grid-column>
        <sl-grid-column path="status" width="160"></sl-grid-column>
      </sl-grid>
    `);

    await waitForGridToRenderData(grid);

    grid.tbody.rows[0].cells[1].focus();
    await userEvent.keyboard('{PageDown}');

    expect(grid.shadowRoot!.activeElement).toBe(grid.tbody.rows[4].cells[1]);

    await userEvent.keyboard('{PageDown}');

    expect(grid.shadowRoot!.activeElement).toBe(grid.tbody.rows[4].cells[1]);
    expect(dataSource.page).toBe(0);
    expect(grid.keyboardPageSize).toBe(10);

    dataSource.setPageSize(50);
    dataSource.update();

    await expect.poll(() => grid.tbody.querySelector('tr[index="10"]')).not.toBeNull();

    grid.tbody.rows[0].cells[1].focus();
    await userEvent.keyboard('{PageDown}');

    expect(grid.shadowRoot!.activeElement?.closest('tr')?.getAttribute('index')).toBe('10');
    expect(grid.keyboardPageSize).toBe(10);
  });

  it('should have one tab stop and restore the last cell from either direction', async () => {
    const { grid } = await mount();

    await tab();

    expect(grid.shadowRoot!.activeElement).toBe(grid.thead.rows[0].cells[0]);

    await userEvent.keyboard('{ArrowLeft}{ArrowDown}{End}');
    const actions = grid.tbody.rows[0].cells[2];

    expect(grid.shadowRoot!.activeElement).toBe(actions);

    await tab();

    expect(document.activeElement?.id).toBe('after');

    await tab({ shift: true });

    expect(grid.shadowRoot!.activeElement).toBe(actions);

    await tab({ shift: true });

    expect(document.activeElement?.id).toBe('before');
  });

  it('should commit with Enter, discard with Escape and keep Tab inside the editor', async () => {
    const { grid, items } = await mount();

    await tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{Enter}');

    const editor = grid.tbody.querySelector<TextField>('[data-grid-editor]')!,
      button = grid.tbody.querySelector('[data-grid-edit]');

    expect(grid.shadowRoot!.activeElement).toBe(editor.input);

    await userEvent.keyboard('{End} changed{Tab}');

    expect(grid.shadowRoot!.activeElement).toBe(editor.input);

    await userEvent.keyboard('{Escape}');

    expect(items[0].note).toBe('Original');
    expect(grid.shadowRoot!.activeElement).toBe(button);

    await userEvent.keyboard('{Enter}{End} saved{Enter}');

    expect(items[0].note).toBe('Original saved');
    expect(grid.shadowRoot!.activeElement).toBe(button);
    expect(button?.textContent?.trim()).toBe('Original saved');
  });

  it('should save pending edits when scrolling unmounts the edited row', async () => {
    const { grid, items } = await mount(200),
      row = grid.tbody.rows[0],
      edit = row.querySelector<Button>('[data-grid-edit]')!;

    await expect.poll(() => getComputedStyle(edit).visibility).toBe('visible');
    edit.focus();

    await userEvent.keyboard('{Enter}');
    const input = row.querySelector<TextField>('[data-grid-editor]')!.input;
    input.setSelectionRange(input.value.length, input.value.length);
    await userEvent.keyboard(' saved');

    expect(items[0].note).toBe('Original');

    grid.parentElement!.scrollTop = grid.parentElement!.scrollHeight;

    await expect.poll(() => row.isConnected).toBe(false);
    await expect.poll(() => items[0].note).toBe('Original saved');

    const virtualizer = (grid.tbody as VirtualizerHostElement)[virtualizerRef]!;

    virtualizer.element(0)?.scrollIntoView({ block: 'start' });

    await expect
      .poll(() => grid.tbody.querySelector('tr[index="0"] [data-grid-edit]')?.textContent?.trim())
      .toBe('Original saved');
  });

  it('should enter on the first enabled action and reach disabled actions without wrapping', async () => {
    const { grid } = await mount();

    await tab();
    await userEvent.keyboard('{ArrowDown}{End}');

    const cell = grid.tbody.rows[0].cells[2],
      entry = cell,
      [disabled, enabled] = cell.querySelectorAll('button'),
      link = cell.querySelector('a'),
      { x, y } = enabled.getBoundingClientRect();

    await userEvent.keyboard('{Enter}');

    expect(grid.shadowRoot!.activeElement).toBe(enabled);
    expect(entry.checkVisibility({ visibilityProperty: true })).toBe(true);
    expect(cell.querySelector('[data-grid-access]')).toBeNull();
    expect(enabled.getBoundingClientRect()).toMatchObject({ x, y });

    await tab({ shift: true });
    await tab({ shift: true });

    expect(grid.shadowRoot!.activeElement).toBe(disabled);
    expect(disabled.getAttribute('aria-disabled')).toBe('true');

    await tab();
    await tab();
    await tab();

    expect(grid.shadowRoot!.activeElement).toBe(link);

    await userEvent.keyboard('{Escape}');

    expect(grid.shadowRoot!.activeElement).toBe(entry);
    expect(disabled.disabled).toBe(true);
  });

  it('should show one inset focus indicator on the edit button or editor without outlining the cell', async () => {
    const { grid } = await mount();

    await tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');

    const cell = grid.tbody.rows[0].cells[1],
      edit = cell.querySelector<Button>('[data-grid-edit]')!,
      editor = cell.querySelector<TextField>('[data-grid-editor]')!;

    await edit.updateComplete;

    const assertVisibleOutline = (target: HTMLElement): void => {
      const style = getComputedStyle(target),
        bounds = target.getBoundingClientRect(),
        cellBounds = cell.getBoundingClientRect();

      expect(getComputedStyle(cell).outlineStyle).toBe('none');
      expect(style.outlineStyle).toBe('solid');
      expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
      expect(style.outlineColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(parseFloat(style.outlineOffset)).toBeLessThan(0);
      expect(bounds.left).toBeGreaterThanOrEqual(cellBounds.left);
      expect(bounds.right).toBeLessThanOrEqual(cellBounds.right);
      expect(bounds.top).toBeGreaterThanOrEqual(cellBounds.top);
      expect(bounds.bottom).toBeLessThanOrEqual(cellBounds.bottom);
    };

    assertVisibleOutline(edit.button);

    await userEvent.keyboard('{Enter}');

    await expect.poll(() => editor.hasFocusRing).toBe(true);
    assertVisibleOutline(editor);

    await userEvent.keyboard('{Escape}');

    assertVisibleOutline(edit.button);
  });

  it('should show the placeholder for an empty cell without saving it as the value', async () => {
    const item = { note: '' },
      grid = await fixture<Grid>(html`
        <sl-grid arrow-navigation .items=${[item]}>
          <sl-grid-text-field-column
            path="note"
            placeholder="Add a note"
            width="180"></sl-grid-text-field-column>
        </sl-grid>
      `);
    await waitForGridToRenderData(grid);

    const entry = grid.tbody.querySelector<Button>('[data-grid-edit]')!,
      editor = grid.tbody.querySelector<TextField>('[data-grid-editor]')!;

    expect(entry.textContent?.trim()).toBe('Add a note');

    entry.focus();
    await userEvent.keyboard('{Enter}');

    expect(grid.shadowRoot!.activeElement).toBe(editor.input);
    expect(editor.input.placeholder).toBe('Add a note');
    expect(editor.input.value).toBe('');

    await userEvent.keyboard('{Enter}');

    expect(item.note).toBe('');
    expect(entry.textContent?.trim()).toBe('Add a note');

    await userEvent.keyboard('{Enter}Paid{Enter}');

    expect(item.note).toBe('Paid');
    expect(entry.textContent?.trim()).toBe('Paid');
  });

  it('should edit a single native text input through its value button and restore cancelled changes', async () => {
    const item = { note: 'Original' },
      grid = await fixture<Grid>(html`
        <sl-grid arrow-navigation .items=${[item]}>
          <sl-grid-column
            header="Note"
            width="220"
            .renderer=${() => html`
              <input
                aria-label="Note"
                .value=${item.note}
                @input=${(event: Event) => (item.note = (event.target as HTMLInputElement).value)} />
            `}></sl-grid-column>
        </sl-grid>
      `);
    await waitForGridToRenderData(grid);

    const cell = grid.tbody.rows[0].cells[0],
      entry = cell.querySelector<Button>('[data-grid-access]')!,
      input = cell.querySelector('input')!;

    grid.thead.rows[0].cells[0].focus();
    await userEvent.keyboard('{ArrowDown}');

    expect(grid.shadowRoot!.activeElement).toBe(entry);
    expect(entry.textContent).toBe('Original');
    expect(entry.button.getAttribute('aria-label')).toBe('Original');
    expect(input.checkVisibility()).toBe(false);

    await userEvent.keyboard('{Space}{End} draft{Tab}');

    expect(grid.shadowRoot!.activeElement).toBe(input);

    await userEvent.keyboard('{Escape}');

    expect(grid.shadowRoot!.activeElement).toBe(entry);
    expect(input.value).toBe('Original');
    expect(item.note).toBe('Original');

    await userEvent.keyboard('{Enter}{End} saved{Enter}');

    expect(grid.shadowRoot!.activeElement).toBe(entry);
    expect(entry.textContent).toBe('Original saved');
    expect(item.note).toBe('Original saved');

    await userEvent.keyboard('{Enter}');
    await userEvent.clear(input);
    await userEvent.keyboard('{Enter}');

    expect(entry.button.getAttribute('aria-label')).toBe('Edit empty cell');
  });

  it('should skip CSS-hidden controls on entry and when tabbing in either direction', async () => {
    const grid = await fixture<Grid>(html`
      <sl-grid arrow-navigation .items=${[{}]}>
        <sl-grid-column
          header="Actions"
          width="250"
          .renderer=${() => html`
            <button style="visibility: hidden">Hidden first</button>
            <button>Open</button>
            <span style="visibility: hidden"><button>Hidden middle</button></span>
            <button>More</button>
          `}></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(grid);

    const [, open, , more] = grid.tbody.rows[0].querySelectorAll('button');

    grid.thead.rows[0].cells[0].focus();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(grid.shadowRoot!.activeElement).toBe(open);

    await tab();

    expect(grid.shadowRoot!.activeElement).toBe(more);

    await tab({ shift: true });

    expect(grid.shadowRoot!.activeElement).toBe(open);
  });

  it('should let a menu consume the first Escape before leaving the cell', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <button type="button">Before</button>
        <sl-grid arrow-navigation .items=${[{}]}>
          <sl-grid-column
            header="Actions"
            width="300"
            .scopedElements=${{ 'sl-menu-button': MenuButton, 'sl-menu-item': MenuItem }}
            .renderer=${() => html`
              <sl-menu-button>
                <span slot="button">Options</span>
                <sl-menu-item>Download</sl-menu-item>
              </sl-menu-button>
              <button type="button">Archive</button>
            `}>
          </sl-grid-column>
        </sl-grid>
      </div>
    `);

    const grid = wrapper.querySelector('sl-grid')!;
    await waitForGridToRenderData(grid);

    const menuButton = grid.tbody.querySelector('sl-menu-button')!;
    await menuButton.updateComplete;

    wrapper.querySelector('button')!.focus();
    await tab();
    await userEvent.keyboard('{ArrowDown}{Enter}{ArrowDown}');

    await expect.poll(() => menuButton.menu.matches(':popover-open')).toBe(true);

    // Reproduce browsers that drop focus before the closing toggle restores the trigger.
    menuButton.menu.addEventListener(
      'beforetoggle',
      event => {
        if (event.newState !== 'closed') return;
        let focused = document.activeElement;
        while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
        if (focused instanceof HTMLElement) focused.blur();
      },
      { once: true }
    );

    await userEvent.keyboard('{Escape}');

    await expect.poll(() => menuButton.menu.matches(':popover-open')).toBe(false);
    await expect.poll(() => grid.shadowRoot!.activeElement).toBe(menuButton);

    await userEvent.keyboard('{Escape}');

    expect(grid.shadowRoot!.activeElement?.hasAttribute('data-grid-actions')).toBe(true);

    await userEvent.keyboard('{Enter}{ArrowDown}');

    await expect.poll(() => menuButton.menu.matches(':popover-open')).toBe(true);

    const cell = grid.tbody.rows[0].cells[0],
      access = cell;

    await tab({ shift: true });

    expect(access.hidden).toBe(false);
    expect(cell.contains(grid.shadowRoot!.activeElement)).toBe(true);

    await tab();

    expect(grid.shadowRoot!.activeElement).toBe(cell.querySelector('button'));
    expect(menuButton.menu.matches(':popover-open')).toBe(false);

    await tab();

    expect(grid.shadowRoot!.activeElement).toBe(cell.querySelector('button'));

    await userEvent.keyboard('{Escape}');

    expect(grid.shadowRoot!.activeElement).toBe(access);
  });

  it('should keep the column when paging and focuses an offscreen row with Ctrl+End', async () => {
    const { grid } = await mount(200);

    await tab();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{PageDown}');

    const focusedRow = (): string | null | undefined =>
      grid.shadowRoot!.activeElement?.closest('tr')?.getAttribute('index');

    await expect.poll(focusedRow).toBe('5');
    expect(grid.shadowRoot!.activeElement?.hasAttribute('data-grid-edit')).toBe(true);

    await userEvent.keyboard('{Control>}{End}{/Control}');

    await expect.poll(focusedRow).toBe('199');
    expect(grid.shadowRoot!.activeElement?.hasAttribute('data-grid-actions')).toBe(true);

    await tab();
    grid.parentElement!.scrollTop = 0;

    await expect.poll(() => grid.tbody.querySelector('tr[index="199"]')).toBeNull();

    await tab({ shift: true });

    await expect.poll(focusedRow).toBe('199');
  });

  it('should keep newer header focus while an offscreen move waits for layout', async () => {
    const { grid } = await mount(200),
      virtualizer = (grid.tbody as VirtualizerHostElement)[virtualizerRef]!,
      pending = Promise.withResolvers<void>(),
      layout = vi.spyOn(virtualizer, 'layoutComplete', 'get').mockReturnValueOnce(pending.promise),
      header = grid.thead.rows[0].cells[0];

    try {
      grid.tbody.rows[0].cells[0].focus();

      await userEvent.keyboard('{Control>}{End}{/Control}');

      expect(layout).toHaveBeenCalled();

      header.focus();

      await expect.poll(() => grid.tbody.querySelector('tr[index="199"]')).not.toBeNull();

      pending.resolve();
      await pending.promise;

      expect(grid.shadowRoot!.activeElement).toBe(header);
    } finally {
      pending.resolve();
      layout.mockRestore();
    }
  });

  it('should activate a control clicked directly with the mouse inside a multi-control cell', async () => {
    const { grid } = await mount();

    const cell = grid.tbody.rows[0].cells[2],
      [, openButton] = cell.querySelectorAll('button');

    let clicked = false;
    openButton.addEventListener('click', () => {
      clicked = true;
    });

    await userEvent.click(openButton);

    expect(clicked).toBe(true);
    expect(cell.querySelector('[data-grid-access]')).toBeNull();
    expect(cell.hidden).toBe(false);
    expect(grid.shadowRoot!.activeElement).toBe(openButton);
  });

  it('should manage sl-grid-select-column controls and lets the select consume the first Escape', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <button id="before" type="button">Before</button>
        <sl-grid arrow-navigation .items=${[{ status: 'Open' }]}>
          <sl-grid-select-column
            header="Status"
            path="status"
            width="200"
            .options=${['Open', 'Closed']}></sl-grid-select-column>
        </sl-grid>
        <button id="after" type="button">After</button>
      </div>
    `);

    const grid = wrapper.querySelector('sl-grid')!;
    await waitForGridToRenderData(grid);

    const select = grid.tbody.querySelector('sl-select')!;
    await select.updateComplete;
    grid.requestUpdate();
    await grid.updateComplete;

    wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
    await tab();
    await userEvent.keyboard('{ArrowDown}');

    const access = grid.tbody.rows[0].querySelector<Button>('[data-grid-access]')!;

    expect(grid.shadowRoot!.activeElement).toBe(access);
    expect(access.button.getAttribute('aria-label')).toBe('Open');

    await tab();

    expect(document.activeElement?.id).toBe('after');

    await tab({ shift: true });

    expect(grid.shadowRoot!.activeElement).toBe(access);

    await userEvent.keyboard('{Enter}');

    expect(grid.shadowRoot!.activeElement).toBe(select.button);

    await userEvent.keyboard('{ArrowDown}');

    await expect.poll(() => select.listbox?.matches(':popover-open')).toBe(true);

    await userEvent.keyboard('{Escape}');

    await expect.poll(() => select.listbox?.matches(':popover-open')).toBe(false);
    expect(grid.shadowRoot!.activeElement).toBe(select.button);

    await userEvent.keyboard('{Escape}');

    expect(grid.shadowRoot!.activeElement).toBe(access);
  });

  it('should focus the cell and preserves native disabled on a single disabled button while adding aria-disabled', async () => {
    let clicked = false;

    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <button id="before" type="button">Before</button>
        <sl-grid arrow-navigation .items=${[{}]}>
          <sl-grid-column
            header="Action"
            width="160"
            .renderer=${() => html`
              <button
                @click=${() => {
                  clicked = true;
                }}
                disabled
                type="button">
                Archive
              </button>
            `}></sl-grid-column>
        </sl-grid>
      </div>
    `);

    const grid = wrapper.querySelector('sl-grid')!;
    await waitForGridToRenderData(grid);

    const cell = grid.tbody.rows[0].cells[0],
      button = cell.querySelector('button')!;

    wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
    await tab();
    await userEvent.keyboard('{ArrowDown}');

    expect(grid.shadowRoot!.activeElement).toBe(cell);
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-disabled')).toBe('true');

    await userEvent.keyboard('{Enter} ');

    expect(clicked).toBe(false);
  });

  it('should manage nested focusable descendants and supports Shift+Tab back to the parent control', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <button id="before" type="button">Before</button>
        <sl-grid arrow-navigation .items=${[{}]}>
          <sl-grid-column
            header="Details"
            width="240"
            .renderer=${() => html`
              <details open>
                <summary>Summary <a href="#nested">Nested link</a></summary>
              </details>
            `}></sl-grid-column>
        </sl-grid>
        <button id="after" type="button">After</button>
      </div>
    `);

    const grid = wrapper.querySelector('sl-grid')!;
    await waitForGridToRenderData(grid);

    const cell = grid.tbody.rows[0].cells[0],
      summary = cell.querySelector('summary')!,
      link = cell.querySelector('a')!;

    expect(link.getAttribute('tabindex')).toBe('-1');

    wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
    await tab();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(grid.shadowRoot!.activeElement).toBe(summary);

    await tab();

    expect(grid.shadowRoot!.activeElement).toBe(link);

    await tab({ shift: true });

    expect(grid.shadowRoot!.activeElement).toBe(summary);
  });

  it('should keep a single tab stop when details are opened and closed', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <button id="before">Before</button>
        <sl-grid arrow-navigation .items=${[{}]}>
          <sl-grid-column
            header="Details"
            width="240"
            .renderer=${() => html`
              <details>
                <summary>Details</summary>
                <a href="#more">More</a>
              </details>
            `}></sl-grid-column>
        </sl-grid>
        <button id="after">After</button>
      </div>
    `);

    const grid = wrapper.querySelector('sl-grid')!;
    await waitForGridToRenderData(grid);

    const cell = grid.tbody.rows[0].cells[0],
      details = cell.querySelector('details')!,
      summary = details.querySelector('summary')!;

    wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
    await tab();
    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(details.open).toBe(true);

    await tab();

    expect(document.activeElement?.id).toBe('after');

    await tab({ shift: true });

    expect(grid.shadowRoot!.activeElement).toBe(cell);

    await userEvent.keyboard('{Enter}{Enter}');

    expect(details.open).toBe(false);
    expect(grid.shadowRoot!.activeElement).toBe(summary);

    await tab({ shift: true });

    expect(document.activeElement?.id).toBe('before');
  });

  it('should move focus to the bulk actions toolbar on Tab when a row is selected', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <button id="before" type="button">Before</button>
        <sl-grid arrow-navigation .items=${[{ name: 'Item 1' }]}>
          <sl-grid-selection-column width="40"></sl-grid-selection-column>
          <sl-grid-column path="name" width="140"></sl-grid-column>
        </sl-grid>
        <button id="after" type="button">After</button>
      </div>
    `);

    const grid = wrapper.querySelector('sl-grid')!;
    await waitForGridToRenderData(grid);

    wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
    await tab();
    await userEvent.keyboard('{ArrowDown} ');

    await expect.poll(() => grid.dataSource?.selected).toBe(1);

    await tab();
    const cancelSelection = grid.shadowRoot!.querySelector('[part="bulk-actions"] sl-button');

    expect(grid.shadowRoot!.activeElement).toBe(cancelSelection);
  });

  it('should keep arrow navigation working while the bulk actions are shown', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <button id="before" type="button">Before</button>
        <sl-grid arrow-navigation .items=${[{ name: 'Item 1' }, { name: 'Item 2' }]}>
          <sl-grid-selection-column width="40"></sl-grid-selection-column>
          <sl-grid-column path="name" width="140"></sl-grid-column>
        </sl-grid>
      </div>
    `);

    const grid = wrapper.querySelector('sl-grid')!;
    await waitForGridToRenderData(grid);

    wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
    await tab();
    await userEvent.keyboard('{ArrowDown} ');

    await expect
      .poll(() => grid.shadowRoot!.querySelector('[part="bulk-actions"]')?.matches(':popover-open'))
      .toBe(true);

    await userEvent.keyboard('{ArrowRight}');

    expect(grid.shadowRoot!.activeElement).toBe(grid.tbody.rows[0].cells[1]);

    await userEvent.keyboard('{ArrowDown}');

    expect(grid.shadowRoot!.activeElement).toBe(grid.tbody.rows[1].cells[1]);
  });

  it('should name grouped actions cells after their items and restore their header references', async () => {
    const grid = await fixture<Grid>(html`
      <sl-grid .items=${[{ id: 1042 }, { id: 1043 }]}>
        <sl-grid-column-group header="Invoice">
          <sl-grid-column
            header="Actions"
            width="240"
            .renderer=${({ id }: { id: number }) => html`
              <span data-grid-actions-label=${id}>
                <button>Options</button>
                <button>Archive</button>
              </span>
            `}></sl-grid-column>
        </sl-grid-column-group>
      </sl-grid>
    `);
    await waitForGridToRenderData(grid);

    const first = grid.tbody.rows[0].cells[0],
      second = grid.tbody.rows[1].cells[0],
      headerIds = first.getAttribute('aria-labelledby');

    expect(headerIds?.split(' ')).toHaveLength(2);

    grid.arrowNavigation = true;
    await grid.updateComplete;

    await expect.element(first).toHaveAccessibleName('Actions for 1042');
    await expect.element(second).toHaveAccessibleName('Actions for 1043');
    expect(first.getAttribute('aria-describedby')).toContain('grid-access-instructions');

    first.querySelector('span')!.setAttribute('data-grid-actions-label', '1044');

    await expect.poll(() => first.ariaLabel).toBe('Actions for 1044');

    first.querySelector('button')!.hidden = true;

    await expect.poll(() => first.getAttribute('aria-labelledby')).toBe(headerIds);
    expect(first.hasAttribute('aria-label')).toBe(false);

    grid.arrowNavigation = false;
    await grid.updateComplete;

    expect(second.getAttribute('aria-labelledby')).toBe(headerIds);
    expect(second.hasAttribute('aria-label')).toBe(false);
  });

  it('should name the actions of a group row after the group', async () => {
    const dataSource = new ArrayListDataSource(
      [
        { name: 'Item 1', group: 'Group A' },
        { name: 'Item 2', group: 'Group A' }
      ],
      { groupBy: 'group' }
    );

    const grid = await fixture<Grid>(html`
      <sl-grid arrow-navigation .dataSource=${dataSource}>
        <sl-grid-selection-column width="40"></sl-grid-selection-column>
        <sl-grid-column path="name" width="140"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(grid);

    const cell = grid.tbody.querySelector<HTMLElement>('tr[part~="group"] td')!;
    expect(cell.hasAttribute('data-grid-actions')).toBe(true);
    expect(cell.getAttribute('aria-label')).toBe('Actions for Group A');
    expect(cell.getAttribute('aria-describedby')).toContain('grid-access-instructions');
  });

  it('should save the edit when focus leaves the cell', async () => {
    const { grid, items } = await mount();

    await tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{Enter}{End} changed');
    await userEvent.click(grid.tbody.rows[1].cells[0]);

    expect(items[0].note).toBe('Original changed');
    expect(grid.tbody.querySelector<TextField>('[data-grid-editor]')?.hidden).toBe(true);
  });

  it('should keep filter interaction active when its clear button appears and disappears', async () => {
    const grid = await fixture<Grid>(html`
      <sl-grid arrow-navigation .items=${[{ name: 'Sophie' }, { name: 'Noah' }]}>
        <sl-grid-filter-column header="Student" path="name" width="240"></sl-grid-filter-column>
      </sl-grid>
    `);

    await waitForGridToRenderData(grid);
    grid.thead.rows[0].cells[0].focus();

    await userEvent.keyboard('{ArrowDown}');

    const cell = grid.thead.rows[1].cells[0],
      search = grid
        .querySelector('sl-grid-filter-column')!
        .filterElement!.shadowRoot!.querySelector('sl-search-field')!;

    expect(grid.shadowRoot!.activeElement).toBe(cell);
    expect(cell.querySelector('[data-grid-access]')).toBeNull();

    await userEvent.keyboard('{Enter}Sop');

    await expect.poll(() => grid.dataSource!.size).toBe(1);

    expect(search.input.matches(':focus')).toBe(true);

    await userEvent.keyboard('{Escape}');

    expect(grid.shadowRoot!.activeElement).toBe(cell);

    await userEvent.keyboard('{Enter}');

    expect(search.input.matches(':focus')).toBe(true);

    await userEvent.clear(search.input);

    await expect.poll(() => grid.dataSource!.size).toBe(2);

    expect(search.input.matches(':focus')).toBe(true);

    await userEvent.keyboard('{Escape}');

    expect(search.input.matches(':focus')).toBe(false);
    expect(grid.shadowRoot!.activeElement).toBe(cell);
    expect(cell.querySelector('[data-grid-access]')).toBeNull();
  });

  it('should enter a select filter from its header cell without an edit button', async () => {
    const grid = await fixture<Grid>(html`
      <sl-grid arrow-navigation .items=${[{ name: 'Sophie' }, { name: 'Noah' }]}>
        <sl-grid-filter-column
          header="Student"
          mode="select"
          path="name"
          width="240"></sl-grid-filter-column>
      </sl-grid>
    `);

    await waitForGridToRenderData(grid);
    grid.thead.rows[0].cells[0].focus();

    await userEvent.keyboard('{ArrowDown}');

    const cell = grid.thead.rows[1].cells[0],
      select = grid
        .querySelector('sl-grid-filter-column')!
        .filterElement!.shadowRoot!.querySelector('sl-select')!;

    expect(grid.shadowRoot!.activeElement).toBe(cell);
    expect(cell.querySelector('[data-grid-access]')).toBeNull();
    expect(select.button.checkVisibility({ visibilityProperty: true })).toBe(true);

    await userEvent.keyboard('{Enter}');

    expect(select.button.matches(':focus')).toBe(true);

    await userEvent.keyboard('{ArrowDown}');

    await expect.poll(() => select.listbox?.matches(':popover-open')).toBe(true);

    await userEvent.keyboard('{Escape}');

    await expect.poll(() => select.button.matches(':focus')).toBe(true);

    await userEvent.keyboard('{Escape}');

    expect(grid.shadowRoot!.activeElement).toBe(cell);
  });

  it('should include a sticky group header in arrow navigation without an extra tab stop', async () => {
    const dataSource = new ArrayListDataSource(
        Array.from({ length: 60 }, (_, index) => ({
          name: `Item ${index + 1}`,
          group: index < 30 ? 'Group A' : 'Group B'
        })),
        { groupBy: 'group' }
      ),
      wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button id="before">Before</button>
          <div style="max-block-size: 260px; overflow: auto">
            <sl-grid arrow-navigation .dataSource=${dataSource}>
              <sl-grid-column header="Student" path="name" width="240"></sl-grid-column>
            </sl-grid>
          </div>
          <button id="after">After</button>
        </div>
      `),
      grid = wrapper.querySelector('sl-grid')!;

    await waitForGridToRenderData(grid);
    grid.thead.rows[0].cells[0].focus();
    grid.parentElement!.scrollTop = 350;

    await expect.poll(() => grid.stickyGroup).toBeDefined();

    const row = grid.shadowRoot!.querySelector<HTMLTableRowElement>('#grid-sticky-group')!,
      group = row.querySelector('sl-grid-group-header')!;

    await group.updateComplete;

    const button = group.shadowRoot!.querySelector('sl-button')!;

    await button.updateComplete;
    await expect.poll(() => button.button.tabIndex).toBe(-1);

    expect(grid.table.getAttribute('aria-owns')).toBe(row.id);
    expect(row.getAttribute('role')).toBe('row');
    expect(row.cells[0].getAttribute('role')).toBe('gridcell');

    button.focus();

    await userEvent.keyboard('{ArrowDown}');

    await expect
      .poll(() => grid.shadowRoot!.activeElement?.closest('tr')?.getAttribute('index'))
      .toBe('1');

    await tab();

    expect(document.activeElement?.id).toBe('after');
  });
});
