import { Avatar } from '@sl-design-system/avatar';
import { Button } from '@sl-design-system/button';
import {
  ArrayListDataSource,
  FetchListDataSource,
  FetchListDataSourceError,
  type ListDataSourceGroupItem,
  isListDataSourceGroupItem
} from '@sl-design-system/data-source';
import { type Student, getStudents } from '@sl-design-system/example-data';
import { type StoryObj } from '@storybook/web-components-vite';
import { type TemplateResult, html } from 'lit';
import '.././register.js';
import { avatarRenderer } from './story-utils.js';

type Story = StoryObj;

/**
 * Renders the custom group header content. The button shows "Add student", but its accessible name
 * is "Add student to GROUP NAME", so every button in the grid has a unique name. The name comes
 * from a hidden element referenced with `aria-labelledby`.
 */
const addStudentGroupHeaderRenderer = (item: ListDataSourceGroupItem): TemplateResult => {
  const labelId = `add-student-label-${String(item.id)}`;

  return html`
    <span slot="group-heading">${item.label} (${item.count})</span>
    <span hidden id=${labelId}>Add student to ${item.label}</span>
    <sl-button
      aria-labelledby=${labelId}
      size="sm"
      @click=${() => console.log(`Add student to ${item.label}`)}
      >Add student</sl-button
    >
  `;
};

const groupNoteHeaderRenderer = (item: ListDataSourceGroupItem): TemplateResult => html`
  <span slot="group-heading">${item.label}</span>
  <input type="text" aria-label=${`Group note for ${item.label}`} placeholder="Group note" />
`;

export default {
  title: 'Grid/Grouping',
  parameters: {
    // Disables Chromatic's snapshotting on a story level
    chromatic: { disableSnapshot: true }
  }
};

export const Basic: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name'
    });

    return html`
      <p>
        This example shows the basics of grouping. Students are sorted by name and grouped by
        school.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-sort-column
          direction="asc"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-sort-column path="email"></sl-grid-sort-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const StickyGroupHeaders: Story = {
  render: () => {
    const students = Array.from({ length: 120 }, (_, index) => ({
        name: `Student ${index + 1}`,
        email: `student${index + 1}@example.com`,
        group: index < 60 ? 'Class A' : 'Class B'
      })),
      dataSource = new ArrayListDataSource(students, {
        groupBy: 'group',
        selects: 'multiple'
      });

    return html`
      <p>Scroll vertically and horizontally to see the current group remain available.</p>
      <div style="block-size: 320px; inline-size: 450px; overflow: auto">
        <sl-grid
          .dataSource=${dataSource}
          .groupHeaderRenderer=${addStudentGroupHeaderRenderer}
          .scopedElements=${{ 'sl-button': Button }}>
          <sl-grid-selection-column sticky></sl-grid-selection-column>
          <sl-grid-column header="Student" path="name" sticky width="200"></sl-grid-column>
          <sl-grid-column header="Email" path="email" width="300"></sl-grid-column>
        </sl-grid>
      </div>
    `;
  }
};

export const GroupNotes: Story = {
  render: () => {
    const students = Array.from({ length: 120 }, (_, index) => ({
        name: `Student ${index + 1}`,
        email: `student${index + 1}@example.com`,
        group: index < 60 ? 'Class A' : 'Class B'
      })),
      dataSource = new ArrayListDataSource(students, {
        groupBy: 'group',
        selects: 'multiple'
      });

    return html`
      <p>
        Add a note to each group, then scroll vertically and horizontally. Notes stay with their
        group when headers become sticky or their original rows are virtualized.
      </p>
      <div style="block-size: 320px; inline-size: 450px; overflow: auto">
        <sl-grid .dataSource=${dataSource} .groupHeaderRenderer=${groupNoteHeaderRenderer}>
          <sl-grid-selection-column sticky></sl-grid-selection-column>
          <sl-grid-column header="Student" path="name" sticky width="200"></sl-grid-column>
          <sl-grid-column header="Email" path="email" width="300"></sl-grid-column>
        </sl-grid>
      </div>
    `;
  }
};

export const ArrowNavigation: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name',
      sortBy: 'fullName'
    });

    return html`
      <p>
        Tab into the grid and use the arrow keys to move between headers, group headings and student
        cells. Press Enter or Space on a group toggle to collapse or expand the group. Tab and
        Shift+Tab leave the grid.
      </p>
      <p><button type="button">Before the grid</button></p>
      <sl-grid aria-label="Students grouped by school" arrow-navigation .dataSource=${dataSource}>
        <sl-grid-column header="Student" path="fullName" width="240"></sl-grid-column>
        <sl-grid-column header="Email" path="email" width="280"></sl-grid-column>
        <sl-grid-column header="School" path="school.name" width="240"></sl-grid-column>
      </sl-grid>
      <p><button type="button">After the grid</button></p>
    `;
  }
};

export const Collapsed: Story = {
  loaders: [
    async () => {
      const response = await fetch('https://dummyjson.com/products/categories');

      // oxlint-disable-next-line typescript/no-unsafe-assignment
      return { categories: await response.json() };
    }
  ],
  render: (_, { loaded: { categories } }) => {
    interface Category {
      slug: string;
      name: string;
      url: string;
    }

    interface Product {
      id: number;
      title: string;
      description: string;
      category: string;
    }

    interface ProductsResponse {
      products: Product[];
      total: number;
    }

    const dataSource = new FetchListDataSource({
      getId: (item: Product) => item.id,
      groupBy: 'category',
      groups: (categories as Category[]).map(c => ({
        id: c.slug,
        label: c.name,
        type: 'group',
        collapsed: true
      })),
      pageSize: 30,
      fetchPage: async ({ group, page, pageSize }) => {
        const response = await fetch(
          `https://dummyjson.com/products/category/${String(group)}?skip=${page * pageSize}&limit=${pageSize}`
        );

        if (response.ok) {
          const { products, total } = (await response.json()) as ProductsResponse;

          return { items: products, totalItems: total };
        } else {
          throw new FetchListDataSourceError('Failed to fetch data', response);
        }
      }
    });

    return html`
      <p>
        This example shows how you start with all groups collapsed. When you expand a group, its
        products are loaded and displayed. This example uses the <code>FetchListDataSource</code> to
        load the products on demand. The groups are passed to the data source in the constructor via
        the <code>groups</code> option. It uses data from
        <a href="https://dummyjson.com" target="_blank">https://dummyjson.com</a>.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-column header="Product" path="title"></sl-grid-column>
        <sl-grid-column header="Category" path="category"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const SortedByFunction: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name',
      groupSortBy: (a, b) => {
        const valueA = (isListDataSourceGroupItem(a) ? a.label : a.group?.label) ?? '',
          valueB = (isListDataSourceGroupItem(b) ? b.label : b.group?.label) ?? '';

        if (valueA === valueB) {
          return 0;
        } else if (valueA.startsWith('Koninklijk')) {
          return -1;
        } else if (valueB.startsWith('Koninklijk')) {
          return 1;
        } else {
          return valueA?.localeCompare(valueB);
        }
      }
    });

    return html`
      <p>
        This example shows how a custom sort function is used to place "Koninklijk Atheneum" above
        all other (alphabetically) sorted schools. Within the groups, students are sorted by their
        name using the regular sort header.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-sort-column
          direction="asc"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-sort-column path="email"></sl-grid-sort-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const DragAndDrop: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name'
    });

    return html`
      <p>This example shows how you combine grouping with drag and drop.</p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-sort-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-sort-column path="email"></sl-grid-sort-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const Selection: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name',
      selects: 'multiple'
    });

    return html`
      <p>This example shows how you combine grouping with selection.</p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-selection-column
          .formControlLabel=${(student: Student) => student.fullName}></sl-grid-selection-column>
        <sl-grid-sort-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-sort-column path="email"></sl-grid-sort-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const Both: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
      groupBy: 'school.id',
      groupLabelPath: 'school.name'
    });

    return html`
      <p>This example shows how you combine grouping with drag and drop and selection.</p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
        <sl-grid-selection-column
          .formControlLabel=${(student: Student) => student.fullName}></sl-grid-selection-column>
        <sl-grid-sort-column
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-sort-column path="email"></sl-grid-sort-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const CustomGroupHeader: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
        groupBy: 'school.id',
        groupLabelPath: 'school.name'
      }),
      groupHeaderRenderer = addStudentGroupHeaderRenderer;

    return html`
      <p>
        This example shows how you can customize the group header. By using the
        <code>groupHeaderRenderer</code> callback property, it adds an "Add student" button to the
        group header. The button has an <code>aria-labelledby</code> that points to a hidden text
        ("Add student to GROUP NAME"), so each button has a unique name for screen readers. When
        doing this, do not forget to also set the <code>scopedElements</code> property to include
        the custom elements used in the renderer.
      </p>
      <sl-grid
        .dataSource=${dataSource}
        .groupHeaderRenderer=${groupHeaderRenderer}
        .scopedElements=${{ 'sl-button': Button }}>
        <sl-grid-sort-column
          direction="asc"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-sort-column>
        <sl-grid-sort-column path="email"></sl-grid-sort-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const StickyColumnsWithCustomGroupHeader: Story = {
  loaders: [async () => ({ students: (await getStudents()).students })],
  render: (_, { loaded: { students } }) => {
    const dataSource = new ArrayListDataSource(students as Student[], {
        groupBy: 'school.id',
        groupLabelPath: 'school.name'
      }),
      groupHeaderRenderer = addStudentGroupHeaderRenderer;

    return html`
      <style>
        html {
          display: block;
        }
      </style>
      <p>
        This example shows grouped rows with a custom group header and sticky columns while
        scrolling horizontally.
      </p>
      <sl-grid
        .dataSource=${dataSource}
        .groupHeaderRenderer=${groupHeaderRenderer}
        .scopedElements=${{ 'sl-button': Button }}>
        <sl-grid-column
          grow="0"
          header="Nr."
          path="studentNumber"
          sticky
          width="120"></sl-grid-column>
        <sl-grid-column grow="0" path="group.name" sticky width="220"></sl-grid-column>
        <sl-grid-column
          grow="3"
          header="Student"
          path="fullName"
          width="260"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        <sl-grid-column path="email" width="260"></sl-grid-column>
        <sl-grid-column path="school.name" width="260"></sl-grid-column>
        <sl-grid-column path="school.address" width="240"></sl-grid-column>
        <sl-grid-column path="school.city" width="160"></sl-grid-column>
        <sl-grid-column path="school.country" width="160"></sl-grid-column>
      </sl-grid>
    `;
  }
};
