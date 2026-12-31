import {
  ArrayListDataSource,
  FetchListDataSource,
  type FetchListDataSourceOptions,
  type ListDataSourceDataItem,
  type ListDataSourceOptions
} from '@sl-design-system/data-source';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html, nothing } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
  type Grid,
  type GridDraggableRows,
  type GridDropFilter,
  type SlDropEvent
} from './grid.js';
import './register.js';
import { waitForGridToRenderData } from './utils.js';

interface Item {
  id: number;
  name: string;
  group: string;
}

interface Options extends ListDataSourceOptions<Item> {
  arrowNavigation?: boolean;
  draggableRows?: GridDraggableRows;
  dropFilter?: GridDropFilter<Item>;
  path?: string;
  rowAction?: 'activate' | 'select';
}

const createItems = (count: number): Item[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: String.fromCharCode(65 + index),
    group: index < 2 ? 'One' : 'Two'
  }));

describe('sl-grid keyboard drag and drop', () => {
  let grid: Grid<Item>,
    dataSource: ArrayListDataSource<Item>,
    wrapper: HTMLElement,
    ariaNotify: SinonSpy,
    originalAriaNotify: typeof document.ariaNotify,
    onDrop: SinonSpy;

  const mount = async (
    items: Item[] = createItems(4),
    { arrowNavigation, draggableRows, dropFilter, path, rowAction, ...options }: Options = {}
  ): Promise<void> => {
    dataSource = new ArrayListDataSource(items, options);
    wrapper = await fixture<HTMLElement>(html`
      <div>
        <button id="before">Before</button>
        <div id="scroller" style="max-block-size: 260px; overflow: auto">
          <sl-grid
            aria-label="Items"
            no-skip-links
            ?arrow-navigation=${arrowNavigation}
            draggable-rows=${draggableRows ?? nothing}
            row-action=${rowAction ?? nothing}
            .dataSource=${dataSource}
            .dropFilter=${dropFilter}>
            <sl-grid-drag-handle-column path=${path ?? nothing}></sl-grid-drag-handle-column>
            <sl-grid-column path="name" width="140"></sl-grid-column>
          </sl-grid>
        </div>
        <button id="after">After</button>
      </div>
    `);
    grid = wrapper.querySelector<Grid<Item>>('sl-grid')!;
    onDrop = spy();
    grid.addEventListener('sl-grid-drop', onDrop);

    if (items.length) {
      await waitForGridToRenderData(grid);
    }

    await expect.poll(() => getComputedStyle(grid.table).visibility).toBe('visible');
  };

  const getDrop = (): SlDropEvent<Item>['detail'] =>
      (onDrop.lastCall.args[0] as SlDropEvent<Item>).detail,
    getRow = (name: string): HTMLTableRowElement | undefined =>
      Array.from(grid.tbody.rows).find(row => row.cells[1]?.textContent?.trim() === name),
    getHandle = (name: string): HTMLElement =>
      getRow(name)!.querySelector<HTMLElement>('[part="drag-handle-button"]')!,
    getOrder = (): string =>
      dataSource.items.map(item => (item.type === 'data' ? item.data.name : '|')).join(''),
    getRenderedOrder = (): string =>
      Array.from(grid.tbody.rows)
        .sort((a, b) => Number(a.getAttribute('index')) - Number(b.getAttribute('index')))
        .map(row => row.cells[1]?.textContent?.trim() ?? '|')
        .join(''),
    getPart = (name: string): string => getRow(name)!.getAttribute('part')!,
    activeElement = (): Element | null => grid.shadowRoot!.activeElement,
    // `ariaNotify()` in the shared package passes messages on after a delay
    lastMessage = async (): Promise<unknown> => {
      await new Promise(resolve => setTimeout(resolve, 200));

      return ariaNotify.lastCall?.args[0] as unknown;
    },
    press = async (keys: string): Promise<void> => {
      await userEvent.keyboard(keys);
      await grid.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));
    };

  beforeEach(() => {
    originalAriaNotify = document.ariaNotify;
    ariaNotify = spy();
    document.ariaNotify = ariaNotify;
  });

  afterEach(() => {
    document.ariaNotify = originalAriaNotify;
  });

  describe.each([{ arrowNavigation: false }, { arrowNavigation: true }])(
    'with arrowNavigation=$arrowNavigation',
    ({ arrowNavigation }) => {
      beforeEach(async () => {
        await mount(undefined, { arrowNavigation });
        getHandle('B').focus();
      });

      it.each(['{Enter}', ' '])('should start and stop moving with "%s"', async key => {
        await press(key);

        expect(getHandle('B')).to.have.attribute('aria-pressed', 'true');
        expect(getPart('B')).to.contain('moving');

        await press('{ArrowDown}');
        await press(key);

        expect(getHandle('B')).to.have.attribute('aria-pressed', 'false');
        expect(getPart('B')).not.to.contain('moving');
        expect(getOrder()).to.equal('ACBD');
        expect(getRenderedOrder()).to.equal('ACBD');
        expect(activeElement()).to.equal(getHandle('B'));
      });

      it('should keep the focus on the handle and stop at the first and last row', async () => {
        const handle = getHandle('B');

        await press('{Enter}');

        for (const [key, order] of [
          ['{ArrowUp}', 'BACD'],
          ['{ArrowUp}', 'BACD'],
          ['{ArrowDown}', 'ABCD'],
          ['{ArrowDown}', 'ACBD'],
          ['{ArrowDown}', 'ACDB'],
          ['{ArrowDown}', 'ACDB']
        ]) {
          await press(key);

          expect(getRenderedOrder()).to.equal(order);
          expect(activeElement()).to.equal(handle);
        }
      });

      it('should handle key presses that arrive before the grid has rendered', async () => {
        await press('{Enter}');
        await press('{ArrowDown}{ArrowDown}{ArrowUp}{ArrowDown}{Enter}');

        expect(getOrder()).to.equal('ACDB');
        await expect.poll(activeElement).to.equal(getHandle('B'));
      });

      it('should never lose the focus, so that screen readers do not read the handle again', async () => {
        await mount(createItems(150), { arrowNavigation });

        const onFocusChange = spy(),
          scroller = wrapper.querySelector('#scroller')!;

        getHandle('B').focus();
        // WebKit doesn't emit focusout when the focused element is removed
        grid.shadowRoot!.addEventListener('focusin', onFocusChange);
        grid.shadowRoot!.addEventListener('focusout', onFocusChange);
        await press('{Enter}');

        for (let i = 0; i < 12; i++) {
          await press('{ArrowDown}');
        }

        await expect.poll(() => scroller.scrollTop).toBeGreaterThan(0);

        for (let i = 0; i < 3; i++) {
          await press('{ArrowUp}');
        }

        await press('{Escape}');
        // Only one row is still out of view
        await expect.poll(() => scroller.scrollTop).toBeLessThan(50);

        expect(getRenderedOrder()).to.match(/^ABCDEFG/);
        // The order in the DOM is what screen readers use
        expect(
          Array.from(grid.tbody.rows, row => row.cells[1].textContent.trim()).join('')
        ).to.match(/^ABCDEFG/);
        expect(activeElement()).to.equal(getHandle('B'));
        expect(onFocusChange).not.to.have.been.called;
      });

      it('should put the row back with Escape, without dropping it', async () => {
        const onKeydown = spy();

        wrapper.addEventListener('keydown', onKeydown);
        await press('{Enter}{ArrowDown}{ArrowDown}{Escape}');

        expect(getOrder()).to.equal('ABCD');
        expect(onDrop).not.to.have.been.called;
        // Don't close a surrounding dialog
        expect(onKeydown).not.to.have.been.called;
        await expect.poll(activeElement).to.equal(getHandle('B'));
        expect(await lastMessage()).to.equal('Move canceled. Position 2 of 4');
      });

      it('should not scroll or navigate while moving', async () => {
        const defaultPrevented: boolean[] = [];

        await press('{Enter}');
        window.addEventListener(
          'keydown',
          event => setTimeout(() => defaultPrevented.push(event.defaultPrevented)),
          { capture: true, once: false, signal: AbortSignal.timeout(1000) }
        );
        await press('{ArrowDown}{ArrowLeft}{ArrowRight}{Home}{End}{PageUp}{PageDown}');
        await new Promise(resolve => setTimeout(resolve));

        expect(defaultPrevented).to.deep.equal(Array.from({ length: 7 }, () => true));
        expect(getOrder()).to.equal('ACBD');
        expect(activeElement()).to.equal(getHandle('B'));
      });

      it('should emit the same events as dragging with a pointer', async () => {
        const events: string[] = [];

        ['sl-grid-dragstart', 'sl-grid-drop', 'sl-grid-dragend'].forEach(name =>
          grid.addEventListener(name, () => events.push(name))
        );

        await press('{Enter}{ArrowDown}');
        expect(events).to.deep.equal(['sl-grid-dragstart']);

        await press('{Enter}');
        expect(events).to.deep.equal(['sl-grid-dragstart', 'sl-grid-drop', 'sl-grid-dragend']);

        const { item, relativeItem, position } = getDrop();

        expect((item as ListDataSourceDataItem<Item>).data.name).to.equal('B');
        expect(relativeItem?.name).to.equal('C');
        expect(position).to.equal('after');
      });

      it('should drop the row where it is shown when the focus leaves', async () => {
        await press('{Enter}{ArrowDown}');
        wrapper.querySelector<HTMLElement>('#after')!.focus();

        await expect.poll(() => getPart('B')).not.to.contain('moving');
        expect(getOrder()).to.equal('ACBD');
        expect(onDrop).to.have.been.calledOnce;
        expect(document.activeElement).to.have.property('id', 'after');
      });
    }
  );

  describe('handle', () => {
    it('should have a role, name and description', async () => {
      await mount();

      const handle = getHandle('A'),
        description = grid.shadowRoot!.getElementById(handle.getAttribute('aria-describedby')!);

      expect(handle).to.have.attribute('role', 'button');
      expect(handle).to.have.attribute('aria-label', 'Row 1, reorder');
      expect(description).to.have.trimmed.text('Press Enter or Space to start moving the row.');
    });

    it('should only change its name after dropping the row', async () => {
      await mount();
      getHandle('A').focus();
      await press('{Enter}');
      await press('{ArrowDown}');
      // Otherwise screen readers can read the handle again, instead of the new position
      expect(getHandle('A')).to.have.attribute('aria-label', 'Row 1, reorder');

      await press('{Enter}');
      expect(getHandle('A')).to.have.attribute('aria-label', 'Row 2, reorder');
      expect(getHandle('B')).to.have.attribute('aria-label', 'Row 1, reorder');
    });

    it('should include the page in its name', async () => {
      await mount(createItems(4), { pagination: true, page: 1, pageSize: 2 });

      expect(getHandle('C')).to.have.attribute('aria-label', 'Row 3, reorder');
    });

    it('should not describe how to start moving while moving', async () => {
      await mount();
      getHandle('A').focus();
      await press('{Enter}');
      expect(getHandle('A')).not.to.have.attribute('aria-describedby');

      await press('{Enter}');
      expect(getHandle('A')).to.have.attribute('aria-describedby');
    });

    it('should not be there for rows which are not draggable', async () => {
      await mount(
        [
          { id: 1, name: 'A', group: '' },
          { id: 2, name: 'B', group: '' }
        ].map(item => ({ ...item, draggable: item.id === 1 })),
        { path: 'draggable' }
      );

      expect(getHandle('A')).to.exist;
      expect(getHandle('B')).not.to.exist;
    });

    it('should be reachable with Tab', async () => {
      await mount();
      wrapper.querySelector<HTMLElement>('#before')!.focus();

      await userEvent.tab();
      expect(activeElement()).to.equal(getHandle('A'));

      await userEvent.tab();
      expect(activeElement()).to.equal(getHandle('B'));
    });

    it('should start and stop moving when activated by assistive technology', async () => {
      await mount(undefined, { rowAction: 'select' });

      getHandle('A').click();
      await expect.poll(() => getPart('A')).to.contain('moving');
      expect(activeElement()).to.equal(getHandle('A'));

      getHandle('A').click();
      await expect.poll(() => getPart('A')).not.to.contain('moving');
      expect(dataSource.selected).to.equal(0);
    });

    // NVDA in browse mode; the click has the same `detail` as one with a mouse
    describe.each([
      { browser: 'Chromium', pointerType: 'mouse', press: true },
      { browser: 'Firefox', pointerType: '', press: false }
    ])('simulated click in $browser', ({ pointerType, press: hasPress }) => {
      const click = (handle: HTMLElement): void => {
        const init = { bubbles: true, composed: true, pointerType, pressure: 0 };

        if (hasPress) {
          handle.dispatchEvent(new PointerEvent('pointerdown', init));
        }

        handle.dispatchEvent(new PointerEvent('click', { ...init, detail: 1 }));
      };

      it.each([false, true])(
        'should move the row with the focus on the cell when arrowNavigation is %s',
        async arrowNavigation => {
          await mount(undefined, { arrowNavigation, rowAction: 'select' });

          const cell = getHandle('A').closest('td')!,
            tabIndex = cell.getAttribute('tabindex');

          click(getHandle('A'));
          await expect.poll(() => getPart('A')).to.contain('moving');
          expect(activeElement()).to.equal(cell);

          await press('{ArrowDown}');
          expect(getOrder()).to.equal('BACD');
          expect(activeElement()).to.equal(getHandle('A').closest('td'));

          await press('{Enter}');
          expect(getPart('A')).not.to.contain('moving');
          expect(onDrop).to.have.been.calledOnce;
          await expect.poll(activeElement).to.equal(getHandle('A'));
          expect(getHandle('A').closest('td')!.getAttribute('tabindex')).to.equal(tabIndex);
          expect(dataSource.selected).to.equal(0);
        }
      );

      it('should put the row back when pressing Escape', async () => {
        await mount();

        click(getHandle('A'));
        await press('{ArrowDown}{Escape}');

        expect(getOrder()).to.equal('ABCD');
        expect(onDrop).not.to.have.been.called;
        await expect.poll(activeElement).to.equal(getHandle('A'));
      });

      it('should drop the row when clicking the handle again', async () => {
        await mount();

        click(getHandle('A'));
        await press('{ArrowDown}');
        click(getHandle('A'));

        await expect.poll(() => getPart('A')).not.to.contain('moving');
        expect(getOrder()).to.equal('BACD');
        expect(onDrop).to.have.been.calledOnce;
      });
    });

    it('should not drop on an unconfirmed target when activating another handle', async () => {
      await mount(undefined, { draggableRows: 'on-top' });
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}');

      getHandle('C').click();
      await expect.poll(() => getPart('C')).to.contain('moving');

      expect(getPart('A')).not.to.contain('moving');
      expect(onDrop).not.to.have.been.called;
    });

    it('should not start moving when clicked with a pointer', async () => {
      await mount();
      await userEvent.click(getHandle('A'));

      expect(getPart('A')).not.to.contain('moving');
    });

    it('should stop moving when pressing a pointer', async () => {
      await mount();
      getHandle('A').focus();
      await press('{Enter}');

      await userEvent.click(getRow('C')!.cells[1]);

      await expect.poll(() => getPart('A')).not.to.contain('moving');
    });

    it('should ignore Enter while the key is held down', async () => {
      await mount();

      const handle = getHandle('A'),
        press = (repeat: boolean) =>
          handle.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Enter', repeat, bubbles: true, composed: true })
          );

      handle.focus();
      press(false);
      press(true);
      await grid.updateComplete;

      expect(getPart('A')).to.contain('moving');
    });
  });

  describe('existing keys', () => {
    it('should navigate between handles and cells when not moving', async () => {
      await mount(undefined, { arrowNavigation: true });
      getHandle('A').focus();

      await press('{ArrowDown}');
      expect(activeElement()).to.equal(getHandle('B'));

      await press('{ArrowRight}');
      expect(activeElement()).to.equal(getRow('B')!.cells[1]);

      await press('{ArrowLeft}{Enter}{ArrowDown}{Enter}{ArrowDown}');
      expect(activeElement()).to.equal(getHandle('D'));
      expect(getOrder()).to.equal('ACBD');

      await press('{ArrowUp}');
      expect(activeElement()).to.equal(getHandle('B'));
    });

    it('should leave a single tab stop with arrow navigation', async () => {
      await mount(undefined, { arrowNavigation: true });
      getHandle('A').focus();
      await press('{ArrowDown}');

      expect(grid.tbody.querySelectorAll('[tabindex="0"]')).to.have.lengthOf(1);

      await userEvent.tab();
      expect(document.activeElement).to.have.property('id', 'after');
    });

    it('should not handle other keys on the handle', async () => {
      await mount();
      getHandle('A').focus();

      const onKeydown = spy();

      grid.addEventListener('keydown', onKeydown);
      await press('{ArrowDown}{ArrowUp}{Escape}{Home}');

      expect(onKeydown).to.have.callCount(4);
      onKeydown
        .getCalls()
        .forEach(({ args: [event] }) => expect(event).to.have.property('defaultPrevented', false));
      expect(getOrder()).to.equal('ABCD');
    });

    it.each(['activate', 'select'] as const)(
      'should not %s the row when moving it',
      async rowAction => {
        await mount(undefined, { rowAction });
        getHandle('A').focus();
        await press('{Enter}{ArrowDown}{Enter}');

        expect(grid.activeRow).to.be.undefined;
        expect(dataSource.selected).to.equal(0);
      }
    );
  });

  describe('announcements', () => {
    it('should announce starting, moving and dropping', async () => {
      await mount();
      getHandle('B').focus();

      await press('{Enter}');
      expect(await lastMessage()).to.equal(
        'Moving row. Position 2 of 4. Use the up and down arrow keys to choose a position, Enter or Space to drop, or Escape to cancel.'
      );

      await press('{ArrowDown}');
      expect(await lastMessage()).to.equal('Position 3 of 4');

      await press('{Enter}');
      expect(await lastMessage()).to.equal('Row dropped. Position 3 of 4');
    });

    it('should only announce the last position when moving quickly', async () => {
      await mount();
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}{ArrowDown}');

      expect(await lastMessage()).to.equal('Position 3 of 4');
      expect(ariaNotify).to.have.been.calledOnce;
    });

    it('should include the page', async () => {
      await mount(undefined, { pagination: true, page: 1, pageSize: 2 });
      getHandle('C').focus();
      await press('{Enter}{ArrowDown}');

      expect(await lastMessage()).to.equal('Position 4 of 4');
    });
  });

  describe('dropping', () => {
    it('should put the row back when sl-grid-drop is canceled', async () => {
      await mount();
      grid.addEventListener('sl-grid-drop', event => event.preventDefault());
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}{ArrowDown}{Enter}');

      expect(getOrder()).to.equal('ABCD');
      await expect.poll(activeElement).to.equal(getHandle('A'));
      expect(await lastMessage()).to.equal('Move canceled. Position 1 of 4');
    });

    it('should not emit sl-grid-drop when the row did not move', async () => {
      await mount();
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}{ArrowUp}{Enter}');

      expect(onDrop).not.to.have.been.called;
    });

    it('should put the row back when the grid is removed', async () => {
      await mount(undefined, { arrowNavigation: true });
      getHandle('A').focus();
      await press('{Enter}');
      await press('{ArrowDown}');
      expect(getOrder()).to.equal('BACD');

      const parent = grid.parentElement!;

      grid.remove();
      expect(getOrder()).to.equal('ABCD');

      parent.append(grid);
      await grid.updateComplete;
      await expect.poll(() => getRenderedOrder()).to.equal('ABCD');
      expect(grid.tbody.querySelector('[part~="moving"]')).not.to.exist;
      expect(onDrop).not.to.have.been.called;

      // The keys still move the row, instead of navigating
      getHandle('A').focus();
      await press('{Enter}');
      await press('{ArrowDown}');

      expect(getOrder()).to.equal('BACD');
      expect(activeElement()).to.equal(getHandle('A'));
    });

    it.each([false, true])(
      'should put the row back when it can no longer be dragged, in a column group: %s',
      async grouped => {
        const items = createItems(4).map(item => ({ ...item, draggable: true }));

        await mount(items, { path: 'draggable' });

        if (grouped) {
          const group = document.createElement('sl-grid-column-group');

          group.append(...grid.children);
          grid.append(group);
          await expect.poll(() => grid.thead.rows.length).toBe(2);
          await expect.poll(() => !!getRow('A')).toBe(true);
        }

        getHandle('A').focus();
        await press('{Enter}');
        await press('{ArrowDown}');
        expect(getOrder()).to.equal('BACD');

        items[0].draggable = false;
        grid.requestUpdate();
        await grid.updateComplete;

        expect(getOrder()).to.equal('ABCD');
        await expect.poll(() => grid.tbody.querySelector('[part~="moving"]')).toBeNull();
        expect(onDrop).not.to.have.been.called;
        expect(await lastMessage()).to.contain('Move canceled');
      }
    );

    it('should stop when the row is removed', async () => {
      await mount();
      const onDragEnd = spy();

      grid.addEventListener('sl-grid-dragend', onDragEnd);
      getHandle('A').focus();
      await press('{Enter}');
      dataSource.addFilter('name', (item: Item) => item.name !== 'A', undefined);
      dataSource.update();
      await grid.updateComplete;
      await press('{ArrowDown}');

      expect(getOrder()).to.equal('BCD');
      expect(grid.tbody.querySelector('[part~="moving"]')).not.to.exist;
      expect(onDrop).not.to.have.been.called;
      expect(onDragEnd).to.have.been.calledOnce;
    });

    it('should emit sl-grid-dragend when the grid is removed', async () => {
      await mount();
      const onDragEnd = spy();

      grid.addEventListener('sl-grid-dragend', onDragEnd);
      getHandle('A').focus();
      await press('{Enter}');
      grid.remove();

      expect(onDragEnd).to.have.been.calledOnce;
    });

    it.each(['on-top', 'on-grid'] as const)(
      'should announce that the move is canceled when sl-grid-drop is canceled for %s',
      async draggableRows => {
        await mount(undefined, { draggableRows });
        grid.addEventListener('sl-grid-drop', event => event.preventDefault());
        getHandle('A').focus();
        await press('{Enter}{ArrowDown}{Enter}');

        expect(onDrop).to.have.been.calledOnce;
        expect(await lastMessage()).to.contain('Move canceled');
      }
    );

    it('should put the row back when the row before it has been removed', async () => {
      await mount();
      getHandle('B').focus();
      await press('{Enter}{ArrowDown}{ArrowDown}');
      expect(getOrder()).to.equal('ACDB');

      const { items } = dataSource,
        restored = spy(dataSource, 'reorder');

      // Remove the row from the data itself, instead of filtering it out
      dataSource.unfilteredItems.splice(
        dataSource.unfilteredItems.findIndex(({ id }) => id === (items[0].id as number)),
        1
      );
      dataSource.update();
      await grid.updateComplete;
      await press('{Escape}');

      expect(getOrder()).to.equal('BCD');
      // Pass the complete item, because other data sources may need its data
      expect(restored.lastCall.args[0]).to.have.nested.property('data.name', 'B');
    });

    it('should not scroll back to the row after the focus has left', async () => {
      await mount(createItems(150));
      getHandle('A').focus();
      await press('{Enter}');

      const scroller = wrapper.querySelector('#scroller')!;

      for (let i = 0; i < 30; i++) {
        await userEvent.keyboard('{ArrowDown}');
      }

      wrapper.querySelector<HTMLElement>('#after')!.focus();
      await expect.poll(() => grid.tbody.querySelector('[part~="moving"]')).toBeNull();
      scroller.scrollTop = 0;
      await new Promise(resolve => setTimeout(resolve, 300));

      expect(scroller.scrollTop).to.equal(0);
    });
  });

  describe('fixed rows', () => {
    const mountFixed = async (fixed: string): Promise<void> => {
      await mount(
        createItems(4).map(item => ({ ...item, draggable: !fixed.includes(item.name) })),
        { path: 'draggable' }
      );
    };

    it('should not move a row past a fixed row at the start or end', async () => {
      await mountFixed('AD');
      getHandle('B').focus();
      await press('{Enter}{ArrowUp}');
      expect(getOrder()).to.equal('ABCD');

      await press('{ArrowDown}{ArrowDown}');
      expect(getOrder()).to.equal('ACBD');
    });

    it('should move past a fixed row in the middle, and back', async () => {
      await mountFixed('BC');
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}');
      // Not between B and C, because both are fixed
      expect(getOrder()).to.equal('BCAD');

      await press('{ArrowDown}');
      expect(getOrder()).to.equal('BCDA');

      await press('{ArrowUp}{ArrowUp}');
      expect(getOrder()).to.equal('ABCD');
    });
  });

  describe('remote data source', () => {
    const mountRemote = async (
      options: Omit<FetchListDataSourceOptions<Item>, 'getId'>,
      name: string
    ): Promise<void> => {
      await mount([]);
      grid.dataSource = new FetchListDataSource<Item>({ getId: ({ id }) => id, ...options });
      await expect.poll(() => !!getRow(name)).toBe(true);
      await grid.recalculateColumnWidths();

      // The handle can only get the focus once the grid is visible and stops rendering
      await expect
        .poll(() => {
          getHandle(name).focus();

          return activeElement() === getHandle(name);
        })
        .toBe(true);
    };

    it('should emit sl-grid-drop without moving the row', async () => {
      const items = createItems(4);

      await mountRemote(
        {
          fetchPage: () => Promise.resolve({ items, totalItems: 4 }),
          pageSize: 4,
          size: 4
        },
        'A'
      );
      await press('{Enter}');
      await press('{ArrowDown}');
      await expect.poll(() => getPart('B')).to.contain('drop-after');
      expect(await lastMessage()).to.equal('Position 2 of 4');

      await press('{ArrowDown}');
      expect(getPart('C')).to.contain('drop-after');

      await press('{ArrowUp}{ArrowUp}');
      expect(grid.tbody.querySelector('[part*="drop-"]')).not.to.exist;

      await press('{ArrowDown}{ArrowDown}{Enter}');
      expect(onDrop).to.have.been.calledOnce;
      expect(getDrop().item).to.have.nested.property('data.name', 'A');
      expect(getDrop().relativeItem?.name).to.equal('C');
      expect(getDrop().position).to.equal('after');
      expect(await lastMessage()).to.equal('Row dropped. Position 3 of 4');
    });

    it('should not drop the row when the focus leaves', async () => {
      await mountRemote(
        {
          fetchPage: () => Promise.resolve({ items: createItems(4), totalItems: 4 }),
          pageSize: 4,
          size: 4
        },
        'A'
      );
      await press('{Enter}{ArrowDown}');
      wrapper.querySelector<HTMLElement>('#after')!.focus();

      await expect.poll(() => getPart('A')).not.to.contain('moving');
      expect(onDrop).not.to.have.been.called;
    });

    it('should work when an earlier page of the group has not loaded', async () => {
      await mountRemote(
        {
          fetchPage: ({ page }) =>
            page === 0
              ? new Promise(() => {})
              : Promise.resolve({ items: createItems(4).slice(2), totalItems: 4 }),
          getGroupId: () => 'One',
          groups: [{ id: 'One', label: 'One', size: 4, collapsed: false }],
          pageSize: 2
        },
        'C'
      );
      await press('{Enter}');

      expect(await lastMessage()).to.contain('One, position 3 of 4');
    });
  });

  describe('between or on top', () => {
    it('should use the drop filter to choose between moving and dropping on top', async () => {
      await mount(undefined, {
        draggableRows: 'between-or-on-top',
        dropFilter: ({ name }: Item) => (name === 'B' ? 'on-top' : name === 'C' ? false : 'between')
      });
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}');
      expect(getPart('B')).to.contain('drop-target');

      // C doesn't accept rows, but D does
      await press('{ArrowDown}');
      expect(getPart('C')).to.contain('drop-after');

      await press('{ArrowUp}{Enter}');
      expect(onDrop).to.have.been.calledOnce;
      expect(getDrop().relativeItem?.name).to.equal('B');
      expect(getDrop().position).to.equal('on-top');
      expect(getOrder()).to.equal('ABCD');
    });

    it('should move the row when dropping it between other rows', async () => {
      await mount(undefined, {
        draggableRows: 'between-or-on-top',
        dropFilter: () => 'between'
      });
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}{ArrowDown}{Enter}');

      expect(getOrder()).to.equal('BCAD');
      expect(getDrop().relativeItem?.name).to.equal('C');
      expect(getDrop().position).to.equal('after');
    });
  });

  describe('sorted and filtered', () => {
    it('should not change the order of a sorted grid', async () => {
      await mount(undefined, { sortBy: 'name', sortDirection: 'desc' });
      getHandle('B').focus();
      await press('{Enter}{ArrowDown}');

      expect(await lastMessage()).to.equal('Position 3 of 4');

      await press('{Enter}');

      expect(getOrder()).to.equal('DCBA');
      expect(dataSource.unfilteredItems.map(({ data }) => data.name).join('')).to.equal('ABCD');
      expect(onDrop).not.to.have.been.called;
    });

    it('should put the row back at its exact position when rows are filtered out', async () => {
      await mount();
      dataSource.addFilter('name', (item: Item) => item.name !== 'B', undefined);
      dataSource.update();
      await expect.poll(getRenderedOrder).to.equal('ACD');

      getHandle('A').focus();
      await press('{Enter}{ArrowDown}');
      expect(getOrder()).to.equal('CAD');

      await press('{Escape}');
      expect(dataSource.unfilteredItems.map(({ data }) => data.name).join('')).to.equal('ABCD');
    });
  });

  describe('grouped', () => {
    it('should move the row within its group', async () => {
      await mount(undefined, { groupBy: 'group' });
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}');

      expect(getOrder()).to.equal('|BA|CD');
      expect(await lastMessage()).to.equal('One, position 2 of 2');
    });

    it('should point out the position in another group and drop the row there', async () => {
      await mount(undefined, { groupBy: 'group' });
      getHandle('B').focus();
      await press('{Enter}{ArrowDown}');

      expect(getPart('C')).to.contain('drop-before');
      expect(await lastMessage()).to.equal('Two, position 1 of 3');

      await press('{ArrowDown}');
      expect(getPart('C')).to.contain('drop-after');

      await press('{ArrowDown}{ArrowDown}');
      expect(getPart('D')).to.contain('drop-after');
      expect(onDrop).not.to.have.been.called;

      await press('{ArrowUp}{Enter}');

      const { relativeItem, position } = getDrop();

      expect(relativeItem?.name).to.equal('C');
      expect(position).to.equal('after');
      expect(getPart('C')).not.to.contain('drop');
    });

    it('should return to its own group', async () => {
      await mount(undefined, { groupBy: 'group' });
      getHandle('B').focus();
      await press('{Enter}{ArrowDown}{ArrowUp}');

      expect(getPart('C')).not.to.contain('drop');

      await press('{ArrowUp}');
      expect(getOrder()).to.equal('|BA|CD');
    });

    it('should drop at the end of a collapsed group', async () => {
      await mount(undefined, { groupBy: 'group' });
      dataSource.collapseGroup('Two');
      dataSource.update();
      await expect.poll(() => grid.tbody.rows.length).to.equal(4);

      getHandle('B').focus();
      await press('{Enter}{ArrowDown}');
      expect(grid.tbody.rows[3].getAttribute('part')).to.equal('group drop-target');

      await press('{Enter}');
      expect(getDrop().relativeItem?.name).to.equal('D');
      expect(getDrop().position).to.equal('after');
    });

    it('should not drop in another group when the focus leaves', async () => {
      await mount(undefined, { groupBy: 'group' });
      getHandle('B').focus();
      await press('{Enter}{ArrowDown}');
      wrapper.querySelector<HTMLElement>('#after')!.focus();

      await expect.poll(() => getPart('B')).not.to.contain('moving');
      expect(onDrop).not.to.have.been.called;
    });
  });

  describe('on top', () => {
    it('should choose a row allowed by the drop filter', async () => {
      await mount(undefined, {
        draggableRows: 'on-top',
        dropFilter: ({ name }: Item) => name !== 'B'
      });
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}');

      expect(getPart('C')).to.contain('drop-target');
      expect(activeElement()).to.equal(getHandle('A'));
      expect(await lastMessage()).to.equal('On top of: Position 3 of 4');

      await press('{ArrowDown}{Enter}');

      expect(onDrop).to.have.been.calledOnce;
      expect(getDrop().relativeItem?.name).to.equal('D');
      expect(getDrop().position).to.equal('on-top');
      expect(getOrder()).to.equal('ABCD');
    });

    it('should not emit sl-grid-drop without a target', async () => {
      await mount(undefined, { draggableRows: 'on-top' });
      getHandle('A').focus();
      await press('{Enter}{ArrowUp}');
      expect(await lastMessage()).to.equal('No row to drop on');

      await press('{Enter}');
      expect(onDrop).not.to.have.been.called;
    });

    it('should cancel when the focus leaves', async () => {
      await mount(undefined, { draggableRows: 'on-top' });
      getHandle('A').focus();
      await press('{Enter}{ArrowDown}');
      wrapper.querySelector<HTMLElement>('#after')!.focus();

      await expect.poll(() => getPart('A')).not.to.contain('moving');
      expect(onDrop).not.to.have.been.called;
    });

    it('should keep working when the row being moved is scrolled out of the grid', async () => {
      await mount(createItems(150), { draggableRows: 'on-top' });
      getHandle('A').focus();
      await press('{Enter}');

      for (let i = 0; i < 80; i++) {
        await press('{ArrowDown}');
      }

      await expect.poll(() => !!grid.tbody.querySelector('[index="80"]')).toBe(true);
      expect(getRow('A')).not.to.exist;
      expect(activeElement()).to.equal(grid.tbody);

      await press('{Escape}');

      await expect.poll(() => !!getRow('A')).toBe(true);
      await expect.poll(activeElement).to.equal(getHandle('A'));
    });
  });

  it('should drop on the grid', async () => {
    await mount(undefined, { draggableRows: 'on-grid' });
    getHandle('A').focus();
    await press('{Enter}');
    expect(grid.tbody).to.have.class('drop-target');

    await press('{ArrowDown}{Enter}');

    expect(grid.tbody).not.to.have.class('drop-target');
    expect(onDrop).to.have.been.calledOnce;
    expect(getDrop().position).to.equal('on-grid');
    expect(getOrder()).to.equal('ABCD');
  });

  it.each([false, true])(
    'should keep the row in view in a virtualized grid with arrowNavigation=%s',
    async arrowNavigation => {
      await mount(createItems(150), { arrowNavigation });

      const scroller = wrapper.querySelector('#scroller')!,
        isInView = (): boolean => {
          const row = getRow('A')!.getBoundingClientRect();

          return (
            row.top >= grid.thead.getBoundingClientRect().bottom - 1 &&
            row.bottom <= scroller.getBoundingClientRect().bottom + 1
          );
        };

      getHandle('A').focus();
      await press('{Enter}');

      for (let i = 0; i < 40; i++) {
        await userEvent.keyboard('{ArrowDown}');
      }

      expect(dataSource.items[40]).to.have.property('id', 1);
      await expect.poll(isInView).toBe(true);
      expect(activeElement()).to.equal(getHandle('A'));

      for (let i = 0; i < 20; i++) {
        await userEvent.keyboard('{ArrowUp}');
      }

      await expect.poll(isInView).toBe(true);
      expect(activeElement()).to.equal(getHandle('A'));

      await press('{Escape}');
      await expect.poll(() => !!getRow('A') && isInView()).toBe(true);
      await expect.poll(activeElement).to.equal(getHandle('A'));
    }
  );
});
