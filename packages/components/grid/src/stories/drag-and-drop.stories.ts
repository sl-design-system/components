import { Avatar } from '@sl-design-system/avatar';
import { ArrayListDataSource, isListDataSourceDataItem } from '@sl-design-system/data-source';
import { type Person, type Student, getPeople, getStudents } from '@sl-design-system/example-data';
import { Icon } from '@sl-design-system/icon';
import { MenuButton, MenuItem } from '@sl-design-system/menu';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '.././register.js';
import { type GridDropFilter, type SlDropEvent } from '../grid.js';
import { avatarRenderer } from './story-utils.js';

type Story = StoryObj;

const regroupDroppedPerson = (
  dataSource: ArrayListDataSource<Person>,
  event: SlDropEvent<Person>
): void => {
  const { item, relativeItem } = event.detail,
    targetMembership = relativeItem?.membership;

  if (
    !isListDataSourceDataItem(item) ||
    !targetMembership ||
    item.data.membership === targetMembership
  ) {
    return;
  }

  const updatedPeople = dataSource.unfilteredItems.map(({ data }) =>
    data === item.data ? { ...data, membership: targetMembership } : data
  );

  dataSource.setData(updatedPeople);
  dataSource.update();
};

export default {
  title: 'Grid/Drag and drop',
  parameters: {
    // Disables Chromatic's snapshotting on a story level
    chromatic: { disableSnapshot: true }
  },
  loaders: [async () => ({ students: (await getStudents()).students })]
} satisfies Meta;

export const Basic: Story = {
  render: (_, { loaded: { students } }) => {
    return html`
      <p>
        Drag a row by its handle and drop it between other rows to change their order. Adding a
        <code>sl-grid-drag-handle-column</code> automatically sets <code>draggable-rows</code> to
        <code>between</code>, so the grid reorders the rows as you drag. This example uses unsorted
        columns so the rows keep the order you choose.
      </p>
      <p>
        With the keyboard: move the focus to a drag handle and press Enter or Space to start moving
        the row. Use the up and down arrow keys to choose a position and press Enter or Space again
        to drop the row. Press Escape to put it back.
      </p>
      <sl-grid .items=${students}>
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-column grow="0" header="Nr." path="studentNumber"></sl-grid-column>
        <sl-grid-column
          grow="3"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        <sl-grid-column path="email"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const ArrowNavigation: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[]);

    const move = async (event: Event, student: Student, offset: -1 | 1): Promise<void> => {
      const menuButton = (event.currentTarget as HTMLElement).closest('sl-menu-button')!,
        items = dataSource.items,
        index = items.findIndex(item => isListDataSourceDataItem(item) && item.data === student),
        target = items[index + offset];

      if (index === -1 || !target) {
        return;
      }

      dataSource.reorder(items[index], target, offset === 1 ? 'after' : 'before');
      dataSource.update();

      ariaNotify(`${student.fullName} moved to row ${index + offset + 1} of ${items.length}`);

      // Moving the row in the DOM makes it lose focus, so restore it once the grid has rendered
      await new Promise(resolve => requestAnimationFrame(resolve));
      menuButton.button.focus();
    };

    const actionsRenderer = (student: Student) => {
      const { items } = dataSource,
        index = items.findIndex(item => isListDataSourceDataItem(item) && item.data === student);

      return html`
        <sl-menu-button aria-label="Move ${student.fullName}" fill="ghost" size="sm">
          <sl-icon slot="button" name="ellipsis"></sl-icon>
          <sl-menu-item
            @click=${(event: Event) => move(event, student, -1)}
            ?disabled=${index === 0}>
            Move up
          </sl-menu-item>
          <sl-menu-item
            @click=${(event: Event) => move(event, student, 1)}
            ?disabled=${index === items.length - 1}>
            Move down
          </sl-menu-item>
        </sl-menu-button>
      `;
    };

    return html`
      <p>
        Use the arrow keys to move between cells. On a drag handle, press Enter or Space to start
        moving the row; the up and down arrow keys then move the row instead of the focus. Press
        Enter or Space again to drop the row, or Escape to put it back.
      </p>
      <p>
        Not everyone who uses a pointer can drag. Always offer another way to reorder rows as well,
        such as the "Move up" and "Move down" actions in the last column of this example. After
        moving a row, the focus stays on that row.
      </p>
      <sl-grid aria-label="Students" arrow-navigation .dataSource=${dataSource}>
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-column grow="0" header="Nr." path="studentNumber"></sl-grid-column>
        <sl-grid-column
          grow="3"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        <sl-grid-column path="email"></sl-grid-column>
        <sl-grid-column
          grow="0"
          header="Actions"
          .renderer=${actionsRenderer}
          .scopedElements=${{
            'sl-icon': Icon,
            'sl-menu-button': MenuButton,
            'sl-menu-item': MenuItem
          }}></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const OnTop: Story = {
  loaders: [async () => ({ people: (await getPeople({ count: 10 })).people })],
  render: (_, { loaded: { people } }) => {
    const dataSource = new ArrayListDataSource(people as Person[]);
    const dropFilter: GridDropFilter<Person> = ({ membership }) => membership !== 'Regular';

    const onDrop = (event: SlDropEvent<Person>): void => {
      const { item, relativeItem, position } = event.detail;
      if (position !== 'on-top' || !relativeItem || !dropFilter(relativeItem)) {
        return;
      }

      const items = dataSource.items,
        sourceIndex = items.findIndex(source => source.type === item.type && source.id === item.id),
        targetIndex = items.findIndex(
          target => isListDataSourceDataItem(target) && target.data === relativeItem
        );

      if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
        return;
      }

      dataSource.reorder(item, items[targetIndex], sourceIndex < targetIndex ? 'after' : 'before');
    };

    return html`
      <p>
        Drop a row on a highlighted member to move it to that member's position. Regular members
        cannot be drop targets. In <code>on-top</code> mode, the application handles
        <code>sl-grid-drop</code> and updates the data source explicitly. With the keyboard, the up
        and down arrow keys choose the member to drop on, instead of moving the row.
      </p>
      <sl-grid
        @sl-grid-drop=${onDrop}
        draggable-rows="on-top"
        .dropFilter=${dropFilter}
        .dataSource=${dataSource}>
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        <sl-grid-column path="email"></sl-grid-column>
        <sl-grid-column path="address.phone"></sl-grid-column>
        <sl-grid-column path="membership"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const Fixed: Story = {
  loaders: [async () => ({ people: (await getPeople({ count: 10 })).people })],
  render: (_, { loaded: { people } }) => {
    (people as Array<Person & { draggable: boolean }>).forEach(
      (person, index) => (person.draggable = index > 0 && index <= 6)
    );

    return html`
      <sl-grid .items=${people}>
        <sl-grid-drag-handle-column path="draggable"></sl-grid-drag-handle-column>
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        <sl-grid-column path="email"></sl-grid-column>
        <sl-grid-column path="address.phone"></sl-grid-column>
        <sl-grid-column path="profession"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const Grouping: Story = {
  loaders: [async () => ({ people: (await getPeople({ count: 10 })).people })],
  render: (_, { loaded: { people } }) => {
    const dataSource = new ArrayListDataSource(people as Person[], {
      groupBy: 'membership'
    });

    const onDrop = (event: SlDropEvent<Person>): void => {
      regroupDroppedPerson(dataSource, event);
    };

    return html`
      <p>
        This example shows drag and drop behavior in combination with grouping. You can drag
        individual rows or complete groups. Reordering within a group keeps the current membership.
        Dropping a row onto a different group moves the person into that group by updating the
        membership field. With the keyboard, you can move rows, but not groups. A line shows where
        the row will end up in another group; the row moves there when you drop it.
      </p>
      <sl-grid @sl-grid-drop=${onDrop} .dataSource=${dataSource}>
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-selection-column></sl-grid-selection-column>
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        <sl-grid-column path="email"></sl-grid-column>
        <sl-grid-column path="address.phone"></sl-grid-column>
        <sl-grid-column path="membership"></sl-grid-column>
      </sl-grid>
    `;
  }
};
