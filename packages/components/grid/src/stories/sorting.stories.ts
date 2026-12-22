import { Avatar } from '@sl-design-system/avatar';
import { ArrayListDataSource, FetchListDataSource } from '@sl-design-system/data-source';
import { type Student, getStudents } from '@sl-design-system/example-data';
import { Infotip } from '@sl-design-system/infotip';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '.././register.js';
import { calculateGrandTotals } from '../grand-totals.js';
import { type Pupil, avatarRenderer, classesGrandTotals, pupils } from './story-utils.js';

type Story = StoryObj;

export default {
  title: 'Grid/Sorting',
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
        This example shows how sorting works in a grid. You enable sorting by adding
        <code>sl-grid-sort-column</code> elements to the grid. This will automatically enable
        sorting on the column. If you want to have an initial sort, you can set the
        <code>direction</code> attribute to either <code>asc</code> or <code>desc</code>. Unlike
        filtering, not every column needs to be sortable.
      </p>
      <sl-grid .items=${students}>
        <sl-grid-sort-column grow="0" header="Nr." path="studentNumber"></sl-grid-sort-column>
        <sl-grid-sort-column
          direction="asc"
          grow="3"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-column path="email"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const CustomHeader: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows how to customize a sortable column header by setting the
      <code>header</code> property of <code>sl-grid-sort-column</code> to a renderer function. If
      you use custom elements in the header, add them to the column's
      <code>scopedElements</code> property.
    </p>
    <sl-grid .items=${students}>
      <sl-grid-sort-column
        path="firstName"
        .header=${() => html`
          <span>First name</span>
          <sl-infotip describes="First name" size="sm">
            Sort students by their first name
          </sl-infotip>
        `}
        .scopedElements=${{ 'sl-infotip': Infotip }}>
      </sl-grid-sort-column>
      <sl-grid-sort-column path="lastName"></sl-grid-sort-column>
      <sl-grid-column path="email"></sl-grid-column>
    </sl-grid>
  `
};

export const DataSource: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      sortBy: 'fullName',
      sortDirection: 'asc'
    });

    return html`
      <p>
        This example shows how the grid is sorted by specifying the sort on the data source
        directly. You can set the initial sort by passing the <code>sortBy</code> and
        <code>sortDirection</code> options to the data source.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-sort-column grow="0" header="Nr." path="studentNumber"></sl-grid-sort-column>
        <sl-grid-sort-column
          grow="3"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-column path="email"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const FetchWithGrandTotals: Story = {
  render: () => {
    const dataSource = new FetchListDataSource<Pupil>({
      pageSize: 10,
      fetchPage: ({ page, pageSize, sort }) => {
        const sorted = [...pupils],
          grandTotals = {
            name: calculateGrandTotals(pupils.map(pupil => pupil.name)),
            grade: calculateGrandTotals(pupils.map(pupil => pupil.grade))
          };

        if (sort?.by === 'name' || sort?.by === 'grade') {
          const by = sort.by,
            direction = sort.direction === 'asc' ? 1 : -1;

          sorted.sort(
            (a, b) => direction * (by === 'name' ? a.name.localeCompare(b.name) : a.grade - b.grade)
          );
        }

        return new Promise(resolve =>
          setTimeout(
            () =>
              resolve({
                items: sorted.slice(page * pageSize, page * pageSize + pageSize),
                grandTotals,
                totalItems: pupils.length
              }),
            500
          )
        );
      }
    });

    return html`
      <p>
        This example simulates sorting on a server with a <code>FetchListDataSource</code>. The
        response includes grand totals for all students, not just the current page. Sort a column to
        see that the totals remain visible while the sorted rows load.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-sort-column
          header="Student"
          path="name"
          grand-totals-label="students"
          grand-totals-type="text"></sl-grid-sort-column>
        <sl-grid-column
          header="Class"
          path="class"
          .grandTotals=${classesGrandTotals(pupils)}></sl-grid-column>
        <sl-grid-sort-column
          align="end"
          header="Grade"
          path="grade"
          grand-totals-format="average"
          grand-totals-type="number"></sl-grid-sort-column>
      </sl-grid>
    `;
  }
};

export const CustomSorter: Story = {
  render: (_, { loaded: { students } }) => {
    const sorter = (a: Student, b: Student): number => {
      const lastNameCmp = a.lastName.localeCompare(b.lastName);

      if (lastNameCmp === 0) {
        return a.firstName.localeCompare(b.firstName);
      } else {
        return lastNameCmp;
      }
    };

    return html`
      <p>
        This example shows how you can provide a custom sorter function if the default behavior
        isn't sufficient. The grid sorts items by last name, then first name. You can provide a
        custom sorter function by passing the
        <code>sorter</code> property to the <code>sl-grid-sort-column</code> element. The function
        should return a negative number if the first item is less than the second, a positive number
        if it's greater, and zero if they're equal (similar to the
        <code>Array.prototype.sort</code> method).
      </p>
      <sl-grid .items=${students}>
        <sl-grid-sort-column
          direction="asc"
          header="Student"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}
          .sorter=${sorter}></sl-grid-sort-column>
        <sl-grid-sort-column path="email"></sl-grid-sort-column>
      </sl-grid>
    `;
  }
};

export const Grouped: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name',
      groupSortDirection: 'desc'
    });

    return html`
      <p>
        This example shows how sorting works in combination with grouping. The groups are sorted by
        their labels in descending order. Within the groups, the students are sorted by their name
        in ascending order. This is achieved by setting the <code>groupSortDirection</code> option
        in the data source constructor, and the <code>direction</code> property on the
        <code>sl-grid-sort-column</code> element.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-sort-column grow="0" header="Nr." path="studentNumber"></sl-grid-sort-column>
        <sl-grid-sort-column
          direction="asc"
          grow="3"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-column path="email"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const ArrowNavigation: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      Use the arrow keys to move between headers and cells. Press Enter or Space on a sort button to
      change the sort order.
    </p>
    <sl-grid aria-label="Students" arrow-navigation .items=${students}>
      <sl-grid-sort-column
        header="Student number"
        path="studentNumber"
        width="160"></sl-grid-sort-column>
      <sl-grid-sort-column header="Student" path="fullName" width="240"></sl-grid-sort-column>
      <sl-grid-column header="School" path="school.name" width="240"></sl-grid-column>
    </sl-grid>
  `
};
