import { Avatar } from '@sl-design-system/avatar';
import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import { ArrayListDataSource } from '@sl-design-system/data-source';
import { type Student, getStudents } from '@sl-design-system/example-data';
import { type SearchField } from '@sl-design-system/search-field';
import '@sl-design-system/search-field/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '.././register.js';
import { type GridFilterOption } from '../filter-column.js';
import { avatarRenderer, classesGrandTotals, pupils } from './story-utils.js';

type Story = StoryObj;

export default {
  title: 'Grid/Filtering',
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
        This example filters students based on their name and school. The filters are set
        declaratively on the
        <code>sl-grid-filter-column</code> elements using its <code>value</code> property. It
        filters on the school id, not the school name. This prevents unwanted behavior for schools
        with similar names. But showing the school ids is also unwanted behavior. Therefore, the
        <code>label-path</code> property is used to show the name of the school instead of the id.
      </p>
      <sl-grid .items=${students}>
        <sl-grid-filter-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}
          value="ma"></sl-grid-filter-column>
        <sl-grid-filter-column header="Group" path="group.name"></sl-grid-filter-column>
        <sl-grid-filter-column
          header="School"
          label-path="school.name"
          mode="select"
          path="school.id"
          value="school-3"></sl-grid-filter-column>
      </sl-grid>
    `;
  }
};

export const ArrowNavigation: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      Tab into the grid and use the arrow keys to move between headers, filters and student cells.
      Press Enter or Space on a filter cell to use its controls. Press Escape to return to cell
      navigation. If a dropdown is open, Escape closes it first. Tab and Shift+Tab leave the grid in
      navigation mode.
    </p>
    <p><button type="button">Before the grid</button></p>
    <sl-grid aria-label="Filter students" arrow-navigation .items=${students}>
      <sl-grid-filter-column header="Student" path="fullName" width="240"></sl-grid-filter-column>
      <sl-grid-column header="Email" path="email" width="280"></sl-grid-column>
      <sl-grid-filter-column
        header="School"
        label-path="school.name"
        mode="select"
        path="school.id"
        width="240"></sl-grid-filter-column>
    </sl-grid>
    <p><button type="button">After the grid</button></p>
  `
};

export const DataSource: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      filters: [
        { id: 'filter-school', by: 'school.id', value: 'school-1' },
        { id: 'filter-student', by: 'fullName', value: 'ma' }
      ]
    });

    return html`
      <p>
        This example is filtered on the students name and the school. The difference here is that
        the filter is set programmatically on the data source using the <code>filters</code> option
        in the constructor. Remember to set an <code>id</code> on the
        <code>sl-grid-filter-column</code> element and use the same <code>id</code> as the id
        property in the filter config. That way the filter on the data source and the filter column
        are linked together.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-filter-column
          id="filter-student"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-filter-column>
        <sl-grid-filter-column
          id="filter-school"
          header="School"
          label-path="school.name"
          mode="select"
          path="school.id"></sl-grid-filter-column>
      </sl-grid>
    `;
  }
};

export const Selection: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows how you can combine selection and filtering in a grid. Even though some
      rows may not be visible due to filtering, any selected rows will remain selected.
    </p>
    <sl-grid .items=${students}>
      <sl-grid-selection-column></sl-grid-selection-column>
      <sl-grid-filter-column
        header="Student"
        path="fullName"
        .renderer=${avatarRenderer}
        .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-filter-column>
      <sl-grid-filter-column path="email"></sl-grid-filter-column>
    </sl-grid>
  `
};

export const GroupedMultipleSelection: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name'
    });

    return html`
      <p>
        This example shows how you can enable multiple selection with a select-all checkbox in the
        grid header. You can select multiple rows at once by clicking the checkboxes, or select all
        rows at once using the checkbox in the header. The selection state is preserved even when
        filtering or grouping the data.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-selection-column></sl-grid-selection-column>
        <sl-grid-filter-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-filter-column>
        <sl-grid-filter-column header="Group" path="group.name"></sl-grid-filter-column>
        <sl-grid-filter-column header="Email" path="email"></sl-grid-filter-column>
      </sl-grid>
    `;
  }
};

export const ExplicitOptions: Story = {
  render: (_, { loaded: { students } }) => {
    const schools: GridFilterOption[] = Array.from(
      new Map(
        (students as Student[]).map(student => [
          student.school.id,
          { value: student.school.id, label: student.school.name }
        ])
      ).values()
    ).sort((a, b) => b.label.localeCompare(a.label));

    return html`
      <p>
        This example shows how you can provide an explicit list of options for the filter column.
        Instead of automatically generating the options from the data, you can define them yourself.
        This is useful when you are using a <code>FetchListDataSource</code> or when you want to
        change the order of the options.
      </p>
      <sl-grid .items=${students}>
        <sl-grid-filter-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-filter-column>
        <sl-grid-filter-column
          header="School"
          label-path="school.name"
          mode="select"
          .options=${schools}
          path="school.id"></sl-grid-filter-column>
      </sl-grid>
    `;
  }
};

export const Custom: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      filters: [
        { id: 'custom', by: (student: Student): boolean => student.school.id === 'school-1' }
      ]
    });

    return html`
      <p>
        This example filters students on the "Gymnasium Sankt Georg" school via a custom filter on
        the data source directly. There are no filter columns in this grid.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const EmptyValues: Story = {
  loaders: [],
  render: () => {
    const items = [
      { key: 'Foo', value: 'foo' },
      { key: '"0"', value: '0' },
      { key: '0', value: 0 },
      { key: 'Number', value: 12345 },
      { key: 'Spaces', value: '          ' },
      { key: 'Blank', value: '' },
      { key: 'Null', value: null },
      { key: 'Undefined', value: undefined }
    ];

    return html`
      <p>This example shows how filtering works with different kind of values.</p>
      <sl-grid .items=${items}>
        <sl-grid-filter-column path="key"></sl-grid-filter-column>
        <sl-grid-filter-column path="value"></sl-grid-filter-column>
      </sl-grid>
    `;
  }
};

export const Grouped: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name'
    });

    return html`
      <p>
        This example shows how you can combine grouping with filtering in a grid. Any groups that do
        not have any items that match the filter criteria will not be shown.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-filter-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-filter-column>
        <sl-grid-filter-column path="email"></sl-grid-filter-column>
      </sl-grid>
    `;
  }
};

export const GrandTotalsRow: Story = {
  loaders: [],
  render: () => html`
    <p>
      This example shows how a grand totals row works together with filtering. The totals are
      calculated for the rows that match the active filters, so they change when you filter the
      grid. Try filtering on a class to see the totals update.
    </p>
    <sl-grid .items=${pupils}>
      <sl-grid-filter-column
        header="Student"
        path="name"
        grand-totals-label="students"
        grand-totals-type="text"></sl-grid-filter-column>
      <sl-grid-filter-column
        header="Class"
        path="class"
        .grandTotals=${classesGrandTotals(pupils)}></sl-grid-filter-column>
      <sl-grid-filter-column
        align="end"
        header="Grade"
        path="grade"
        grand-totals-format="average"
        grand-totals-type="number"></sl-grid-filter-column>
    </sl-grid>
  `
};

export const Outside: Story = {
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[]);

    const onInput = ({ target }: Event & { target: SearchField }): void => {
      const value = target.value?.toString().trim() ?? '';

      if (value) {
        const regex = new RegExp(value, 'i');

        dataSource.addFilter('search', ({ fullName, email }) => {
          return regex.test(fullName) || regex.test(email);
        });
      } else {
        dataSource.removeFilter('search');
      }

      dataSource.update();
    };

    return html`
      <style>
        .header {
          display: grid;
          grid-template-rows: auto auto;
          margin-block-end: 1rem;
        }
        sl-search-field {
          justify-self: end;
          width: 300px;
        }
      </style>
      <div class="header">
        <p>
          This example shows how you can filter a grid using an external search field. The way to
          implement this is by listening to the input event of the search field and updating the
          data source accordingly using the
          <code>addFilter</code> and <code>removeFilter</code> methods. When you filter using the
          search field, you can still narrow the filter using the filter columns in the grid. The
          search field is not linked to any of the filter columns.
        </p>
        <sl-search-field @input=${onInput} placeholder="Filter here"></sl-search-field>
      </div>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-filter-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-filter-column>
        <sl-grid-filter-column path="email"></sl-grid-filter-column>
      </sl-grid>
    `;
  }
};
