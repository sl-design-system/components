import {
  ArrayListDataSource,
  type ListDataSourceDataItem,
  isListDataSourceDataItem
} from '@sl-design-system/data-source';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Grid, type GridDraggableRows, type SlDropEvent } from './grid.js';
import './register.js';
import { waitForGridToRenderData } from './utils.js';

type Person = { firstName: string; group?: string; fixed?: boolean };

const nextFrame = (): Promise<void> =>
  new Promise(resolve => requestAnimationFrame(() => resolve()));

describe('sl-grid drag and drop', () => {
  let el: Grid<Person>;

  const rows = (): HTMLTableRowElement[] =>
      Array.from(el.renderRoot.querySelectorAll<HTMLTableRowElement>('tbody tr')),
    order = (): string[] =>
      el
        .dataSource!.items.filter(isListDataSourceDataItem<Person>)
        .map(({ data }) => data.firstName),
    dropTargets = (): Element[] => Array.from(el.renderRoot.querySelectorAll('.drop-target')),
    press = (row: HTMLTableRowElement): void => {
      row
        .querySelector('[part~="drag-handle"]')!
        .dispatchEvent(
          new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true })
        );
    },
    drag = (
      target: Element,
      type: string,
      { clientY = 0, dataTransfer = new DataTransfer() } = {}
    ): DragEvent => {
      const event = new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        clientY,
        composed: true,
        dataTransfer
      });

      target.dispatchEvent(event);

      return event;
    },
    startDrag = async (row: HTMLTableRowElement): Promise<void> => {
      press(row);
      drag(row, 'dragstart');

      // The styles are updated in the next frame, after the drag image has been created
      await nextFrame();
      await el.updateComplete;
    };

  const mount = async (
    draggableRows?: GridDraggableRows,
    options: Partial<Pick<Grid<Person>, 'dropFilter' | 'dropTargetMode'>> = {}
  ): Promise<void> => {
    el = await fixture(html`
      <sl-grid
        .draggableRows=${draggableRows}
        .dropFilter=${options.dropFilter}
        .items=${[{ firstName: 'John' }, { firstName: 'Jane' }, { firstName: 'Alice' }]}>
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-column path="firstName"></sl-grid-column>
      </sl-grid>
    `);

    await waitForGridToRenderData(el);
  };

  describe('on-top', () => {
    beforeEach(async () => {
      await mount('on-top', { dropFilter: (item: Person) => item.firstName !== 'Jane' });
    });

    it('should set the drop target mode only while dragging', async () => {
      expect(el.dropTargetMode).to.be.undefined;

      await startDrag(rows()[0]);

      expect(el.dropTargetMode).to.equal('on-top');
      expect(el).to.have.attribute('drop-target-mode', 'on-top');

      drag(rows()[0], 'dragend');
      await el.updateComplete;

      expect(el.dropTargetMode).to.be.undefined;
      expect(el).not.to.have.attribute('drop-target-mode');
    });

    it('should only highlight the current row when it passes the drop filter', async () => {
      await startDrag(rows()[0]);

      expect(drag(rows()[2], 'dragover').defaultPrevented).to.be.true;
      expect(dropTargets()).to.deep.equal([rows()[2]]);

      // Jane is filtered out, so moving there only clears the previous highlight
      expect(drag(rows()[1], 'dragover').defaultPrevented).to.be.true;
      expect(dropTargets()).to.be.empty;

      drag(rows()[2], 'dragover');
      drag(rows()[0], 'dragend');

      expect(dropTargets()).to.be.empty;
    });

    it('should emit the row that was dropped on without reordering', async () => {
      const onDrop = spy();

      el.addEventListener('sl-grid-drop', onDrop);
      await startDrag(rows()[0]);
      drag(rows()[2], 'dragover');
      drag(rows()[2], 'drop');

      expect(onDrop).to.have.been.calledOnce;

      const { detail } = onDrop.firstCall.args[0] as SlDropEvent<Person>;

      expect(detail.grid).to.equal(el);
      expect((detail.item as ListDataSourceDataItem<Person>).data.firstName).to.equal('John');
      expect(detail.relativeItem?.firstName).to.equal('Alice');
      expect(detail.position).to.equal('on-top');
      expect(order()).to.deep.equal(['John', 'Jane', 'Alice']);
    });
  });

  describe('on-grid', () => {
    it('should highlight the body and emit a drop without a relative item', async () => {
      const dropFilter = spy(() => true),
        onDrop = spy();

      await mount('on-grid', { dropFilter });
      el.addEventListener('sl-grid-drop', onDrop);

      await startDrag(rows()[0]);
      drag(rows()[1], 'dragover');

      // The filter receives the data source item instead of its data in this mode
      expect(dropFilter).to.have.been.calledOnceWithExactly(el.dataSource!.items[1]);
      expect(dropTargets()).to.deep.equal([el.tbody]);

      drag(rows()[1], 'drop');

      const { detail } = onDrop.firstCall.args[0] as SlDropEvent<Person>;

      expect(detail.position).to.equal('on-grid');
      expect(detail).not.to.have.property('relativeItem');

      drag(rows()[0], 'dragend');

      expect(dropTargets()).to.be.empty;
      expect(order()).to.deep.equal(['John', 'Jane', 'Alice']);
    });

    it('should not highlight anything when the drop filter rejects the item', async () => {
      await mount('on-grid', { dropFilter: () => false });

      await startDrag(rows()[0]);

      expect(drag(rows()[1], 'dragover').defaultPrevented).to.be.true;
      expect(dropTargets()).to.be.empty;
      expect(order()).to.deep.equal(['John', 'Jane', 'Alice']);
    });
  });

  describe('between-or-on-top', () => {
    const onDrop = spy();

    beforeEach(async () => {
      onDrop.resetHistory();
      await mount('between-or-on-top', { dropFilter: () => true });
      el.addEventListener('sl-grid-drop', onDrop);
    });

    it('should not choose a drop target mode by itself', async () => {
      await startDrag(rows()[0]);

      expect(el.dropTargetMode).to.be.undefined;

      drag(rows()[2], 'dragover');
      drag(rows()[2], 'drop');

      expect(dropTargets()).to.be.empty;
      expect(onDrop).not.to.have.been.called;
      expect(order()).to.deep.equal(['John', 'Jane', 'Alice']);
    });

    it('should reorder when the drop target mode is between', async () => {
      await startDrag(rows()[0]);
      el.dropTargetMode = 'between';

      const target = rows()[2],
        clientY = target.getBoundingClientRect().bottom - 1;

      drag(target, 'dragover', { clientY });

      expect(order()).to.deep.equal(['Jane', 'Alice', 'John']);

      drag(target, 'drop', { clientY });

      expect((onDrop.firstCall.args[0] as SlDropEvent<Person>).detail.position).to.equal('after');
    });

    it('should highlight the row when the drop target mode is on-top', async () => {
      await startDrag(rows()[0]);
      el.dropTargetMode = 'on-top';

      drag(rows()[2], 'dragover');

      expect(dropTargets()).to.deep.equal([rows()[2]]);

      drag(rows()[2], 'drop');

      expect((onDrop.firstCall.args[0] as SlDropEvent<Person>).detail.position).to.equal('on-top');
      expect(order()).to.deep.equal(['John', 'Jane', 'Alice']);
    });
  });

  describe('between', () => {
    beforeEach(async () => {
      await mount();
    });

    it('should default to between when there is a drag handle column', () => {
      expect(el.draggableRows).to.equal('between');
    });

    it('should emit when dragging starts and ends', async () => {
      const onStart = spy(),
        onEnd = spy(),
        [row] = rows(),
        [item] = el.dataSource!.items;

      el.addEventListener('sl-grid-dragstart', onStart);
      el.addEventListener('sl-grid-dragend', onEnd);

      await startDrag(row);

      expect(onStart).to.have.been.calledOnce;
      expect((onStart.firstCall.args[0] as CustomEvent).detail).to.deep.equal({ grid: el, item });
      expect(onEnd).not.to.have.been.called;

      drag(row, 'dragend');

      expect(onEnd).to.have.been.calledOnce;
      expect((onEnd.firstCall.args[0] as CustomEvent).detail).to.deep.equal({ grid: el, item });
      expect(row).not.to.have.attribute('draggable');
    });

    it('should use a copy of the row with the same cell widths as the drag image', () => {
      const [row] = rows(),
        dataTransfer = new DataTransfer(),
        setDragImage = spy(dataTransfer, 'setDragImage'),
        widths = Array.from(row.cells, cell => cell.getBoundingClientRect().width);

      press(row);
      drag(row, 'dragstart', { dataTransfer });

      const clone = setDragImage.firstCall.args[0] as HTMLTableRowElement;

      expect(clone).not.to.equal(row);
      expect(clone).to.have.attribute('aria-hidden', 'true');
      expect(clone.getRootNode()).to.equal(el.shadowRoot);
      expect(clone.textContent).to.contain('John');
      expect(Array.from(clone.cells, cell => parseFloat(cell.style.width))).to.deep.equal(
        widths.map(width => parseFloat(`${width}`))
      );
      expect(dataTransfer.effectAllowed).to.be.oneOf(['move', 'none']);

      drag(row, 'dragend');

      expect(clone.isConnected).to.be.false;
    });

    it('should ignore drag events when no row of this grid is being dragged', () => {
      const onDrop = spy(),
        onEnd = spy();

      el.addEventListener('sl-grid-drop', onDrop);
      el.addEventListener('sl-grid-dragend', onEnd);

      expect(drag(rows()[1], 'dragover').defaultPrevented).to.be.false;

      drag(rows()[1], 'drop');
      drag(rows()[1], 'dragend');

      expect(onDrop).not.to.have.been.called;
      expect(onEnd).not.to.have.been.called;
    });

    it('should put the row back when it is dragged over another grid', async () => {
      const other = document.createElement('sl-grid');

      el.after(other);
      await startDrag(rows()[2]);
      drag(rows()[0], 'dragover', { clientY: rows()[0].getBoundingClientRect().top + 1 });

      expect(order()).to.deep.equal(['Alice', 'John', 'Jane']);

      drag(other, 'dragover');

      expect(order()).to.deep.equal(['John', 'Jane', 'Alice']);

      drag(rows()[2], 'dragend');
      other.remove();
    });

    it('should stop listening on the window when removed while a handle is pressed', () => {
      const [row] = rows();

      press(row);

      expect(row).to.have.attribute('draggable', 'true');

      el.remove();
      window.dispatchEvent(new MouseEvent('mouseup'));

      expect(row).to.have.attribute('draggable', 'true');
    });

    it('should stop listening on the window when removed while dragging', async () => {
      await startDrag(rows()[0]);
      drag(rows()[2], 'dragover', { clientY: rows()[2].getBoundingClientRect().bottom - 1 });

      expect(order()).to.deep.equal(['Jane', 'Alice', 'John']);

      el.remove();
      drag(document.body, 'dragover');

      expect(order()).to.deep.equal(['Jane', 'Alice', 'John']);
    });
  });

  it('should not start dragging a row with a fixed drag handle', async () => {
    const onStart = spy();

    el = await fixture(html`
      <sl-grid
        @sl-grid-dragstart=${onStart}
        .items=${[
          { firstName: 'John', draggable: false },
          { firstName: 'Jane', draggable: true }
        ]}>
        <sl-grid-drag-handle-column path="draggable"></sl-grid-drag-handle-column>
        <sl-grid-column path="firstName"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    await startDrag(rows()[0]);

    expect(onStart).not.to.have.been.called;

    await startDrag(rows()[1]);

    expect(onStart).to.have.been.calledOnce;
  });

  it('should not highlight a group unless rows are dropped between other rows', async () => {
    const onDrop = spy();

    el = await fixture(html`
      <sl-grid
        @sl-grid-drop=${onDrop}
        .dataSource=${new ArrayListDataSource<Person>(
          [
            { firstName: 'John', group: 'A' },
            { firstName: 'Jane', group: 'B' }
          ],
          { groupBy: 'group' }
        )}
        draggable-rows="on-top">
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-column path="firstName"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    const groups = rows().filter(row => row.part.contains('group')),
      row = rows().find(row => !row.part.contains('group'))!;

    expect(groups.every(group => !group.draggable)).to.be.true;

    await startDrag(row);

    expect(drag(groups[1], 'dragover').defaultPrevented).to.be.false;
    expect(dropTargets()).to.be.empty;

    drag(groups[1], 'drop');

    expect(onDrop).not.to.have.been.called;

    el.draggableRows = 'between';

    expect(drag(groups[1], 'dragover').defaultPrevented).to.be.true;
    expect(dropTargets()).to.deep.equal([groups[1]]);
  });
});
