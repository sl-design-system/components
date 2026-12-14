import { Avatar } from '@sl-design-system/avatar';
import {
  FetchListDataSource,
  FetchListDataSourceError,
  ListDataSourcePlaceholder
} from '@sl-design-system/data-source';
import { type Student, getStudents } from '@sl-design-system/example-data';
import { FormatDate } from '@sl-design-system/format-date';
import { Icon } from '@sl-design-system/icon';
import { Infotip } from '@sl-design-system/infotip';
import { MenuButton as MenuButtonComponent, MenuItem } from '@sl-design-system/menu';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { LitElement, type TemplateResult, css, html } from 'lit';
import { state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import '.././register.js';
import { type GridColumnDataRenderer } from '../column.js';
import { avatarRenderer } from './story-utils.js';

type Story = StoryObj;

interface ResourceFile {
  empty: null;
  name: string;
  type: 'pdf' | 'xls' | 'zip';
}

export default {
  title: 'Grid/Basics',
  parameters: {
    // Disables Chromatic's snapshotting on a story level
    chromatic: { disableSnapshot: true }
  },
  loaders: [async () => ({ students: (await getStudents()).students })]
} satisfies Meta;

export const Basic: Story = {
  render: (_, { loaded: { students } }) => {
    const dateOfBirthRenderer: GridColumnDataRenderer<Student> = ({ dateOfBirth }) => {
      return html`<sl-format-date .date=${dateOfBirth}></sl-format-date>`;
    };

    return html`
      <p>
        This example shows a basic grid with student information. The student column uses a custom
        <code>renderer</code> to render the student's avatar. The date of birth column uses the
        <code>sl-format-date</code> component to format the date.
      </p>
      <sl-grid .items=${students} no-skip-links>
        <sl-grid-column grow="0" header="Nr." path="studentNumber"></sl-grid-column>
        <sl-grid-column
          grow="3"
          header="Student"
          path="fullName"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        <sl-grid-column
          header="Date of birth"
          .renderer=${dateOfBirthRenderer}
          .scopedElements=${{ 'sl-format-date': FormatDate }}></sl-grid-column>
        <sl-grid-column ellipsize-text header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const ArrowNavigation: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      Tab into the grid and use the arrow keys to move between cells and headers. Press Enter or
      Space on an actions cell to access its controls. Press Escape to return to cell navigation.
    </p>
    <p><button type="button">Before the grid</button></p>
    <sl-grid aria-label="Students" arrow-navigation .items=${students}>
      <sl-grid-column header="Student number" path="studentNumber" width="140"></sl-grid-column>
      <sl-grid-column header="Student" path="fullName" width="200"></sl-grid-column>
      <sl-grid-column header="School" path="school.name" width="200"></sl-grid-column>
      <sl-grid-column
        header="Actions"
        width="200"
        .renderer=${({ fullName, email }: Student) => html`
          <span data-grid-actions-label=${fullName}>
            <sl-menu-button size="sm">
              <span slot="button">Options</span>
              <sl-menu-item>View student profile</sl-menu-item>
              <sl-menu-item>View assignments</sl-menu-item>
            </sl-menu-button>
            <a href="mailto:${email}">Contact</a>
          </span>
        `}
        .scopedElements=${{ 'sl-menu-button': MenuButtonComponent, 'sl-menu-item': MenuItem }}>
      </sl-grid-column>
    </sl-grid>
    <p><button type="button">After the grid</button></p>
  `
};

export const ColumnGroups: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows how you can group columns together using the
      <code>sl-grid-column-group</code> component.
    </p>
    <sl-grid .items=${students} striped no-skip-links>
      <sl-grid-column-group header="Name">
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
      </sl-grid-column-group>
      <sl-grid-column-group header="School">
        <sl-grid-column path="school.name"></sl-grid-column>
        <sl-grid-column path="school.city"></sl-grid-column>
        <sl-grid-column path="school.country"></sl-grid-column>
      </sl-grid-column-group>
    </sl-grid>
  `
};

export const DateColumn: Story = {
  render: () => {
    const items = [
      { title: 'Essay', handedIn: new Date(2024, 10, 28, 23, 58), deadline: '2024-11-29' },
      { title: 'Book review', handedIn: null, deadline: '2025-01-10' },
      { title: 'Presentation', handedIn: new Date(2024, 8, 12, 9, 41), deadline: '2024-09-13' },
      { title: 'Lab report', handedIn: new Date(2024, 11, 2, 8, 15), deadline: '2024-11-15' }
    ];

    return html`
      <p>
        Set <code>type="date"</code> on a column to format <code>Date</code> objects, timestamps and
        date strings using the locale. Use <code>formatOptions</code> to pass options to
        <code>Intl.DateTimeFormat</code>, for example to show the time as well. Values that are not
        valid dates are shown as is.
      </p>
      <sl-grid .items=${items} no-skip-links>
        <sl-grid-column header="Assignment" path="title"></sl-grid-column>
        <sl-grid-sort-column header="Deadline" path="deadline" type="date"></sl-grid-sort-column>
        <sl-grid-sort-column
          header="Handed in"
          path="handedIn"
          type="date"
          .formatOptions=${{ dateStyle: 'medium', timeStyle: 'short' }}></sl-grid-sort-column>
      </sl-grid>
    `;
  }
};

export const EllipsizeText: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows how to use the <code>ellipsize-text</code> attribute to truncate text that
      overflows its column. Content that is truncated will also automatically add a tooltip with the
      full text.
    </p>
    <sl-grid
      .items=${students}
      style="max-inline-size: 500px"
      ellipsize-text
      column-divider
      no-skip-links>
      <sl-grid-column path="firstName" width="80"></sl-grid-column>
      <sl-grid-column path="lastName" width="80"></sl-grid-column>
      <sl-grid-column path="school.name" width="100"></sl-grid-column>
      <sl-grid-column path="school.address" width="100"></sl-grid-column>
      <sl-grid-column path="school.city" width="65"></sl-grid-column>
      <sl-grid-column path="school.country" width="75"></sl-grid-column>
    </sl-grid>
  `
};

export const EllipsizeTextWithCustomContent: Story = {
  render: () => {
    const files: ResourceFile[] = [
      {
        empty: null,
        name: 'Some name which has extremely long and very very long filename.pdf',
        type: 'pdf'
      },
      {
        empty: null,
        name: 'OC_6VG_U1-5_woordenlijsten.zip',
        type: 'zip'
      },
      {
        empty: null,
        name: 'Examendioom',
        type: 'xls'
      }
    ];

    const fileTypeStyles = css`
      & .file-type {
        align-items: center;
        block-size: var(--sl-size-300);
        display: inline-flex;
        inline-size: var(--sl-size-300);
        justify-content: center;
      }

      & .file-type svg {
        block-size: var(--sl-size-300);
        fill: none;
        inline-size: var(--sl-size-300);
        stroke: currentColor;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 1.8;
      }

      & .file-type.pdf {
        color: var(--sl-color-foreground-negative-bold);
      }

      & .file-type.xls {
        color: var(--sl-color-foreground-positive-bold);
      }

      & .file-type.zip {
        color: var(--sl-color-foreground-accent-orange-bold);
      }
    `;

    const downloadStyles = css`
      & .download {
        align-items: center;
        appearance: none;
        background: transparent;
        block-size: var(--sl-size-300);
        border: 0;
        color: var(--sl-color-foreground-neutral-bold);
        cursor: pointer;
        display: inline-flex;
        inline-size: var(--sl-size-300);
        justify-content: center;
        padding: 0;
      }

      & .download svg {
        block-size: var(--sl-size-300);
        fill: none;
        inline-size: var(--sl-size-300);
        stroke: currentColor;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 1.8;
      }
    `;

    const fileTypeRenderer: GridColumnDataRenderer<ResourceFile> = ({ type }) => {
      return html`
        <span aria-label="${type.toUpperCase()} file" class="file-type ${type}" role="img">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
            <path d="M6 2h8l4 4v16H6z"></path>
            <path d="M14 2v5h4"></path>
            <path d="M9 13h6"></path>
            <path d="M9 17h6"></path>
          </svg>
        </span>
      `;
    };

    const downloadRenderer: GridColumnDataRenderer<ResourceFile> = ({ name }) => {
      return html`
        <button aria-label="Download ${name}" class="download" type="button">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
            <path d="M12 3v11"></path>
            <path d="m7 10 5 5 5-5"></path>
            <path d="M5 19h14"></path>
          </svg>
        </button>
      `;
    };

    return html`
      <p>
        This example reproduces the layout where an ellipsized text cell is combined with custom
        rendered icon and action cells. Hover the truncated file name to show its tooltip.
      </p>
      <sl-grid .items=${files} style="max-inline-size: 420px" ellipsize-text no-skip-links>
        <sl-grid-column
          grow="0"
          header="Type"
          hide-header-text
          width="48"
          .renderer=${fileTypeRenderer}
          .renderStyles=${() => fileTypeStyles}></sl-grid-column>
        <sl-grid-column header="Name" path="name" width="240"></sl-grid-column>
        <sl-grid-column grow="0" header="Info" path="empty" width="80"></sl-grid-column>
        <sl-grid-column
          grow="0"
          header="Download"
          hide-header-text
          width="48"
          .renderer=${downloadRenderer}
          .renderStyles=${() => downloadStyles}></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const Header: Story = {
  render: (_, { loaded: { students } }) => html`
    <style>
      sl-grid::part(first-name),
      sl-grid::part(school-city) {
        gap: var(--sl-size-100);
      }

      sl-grid::part(school-name) {
        justify-content: space-between;
      }
    </style>
    <p>
      This example shows how to customize the column headers by setting the
      <code>header</code> property of <code>sl-grid-column</code>. If you are using custom elements
      in the header, make sure you add the <code>scopedElements</code> property to the column with
      the used custom elements. If you don't do this, the custom elements won't be rendered
      correctly.
    </p>
    <sl-grid .items=${students} no-skip-links>
      <sl-grid-column
        path="firstName"
        .header=${() => html`
          <span>First name</span>
          <sl-infotip describes="First name" size="md">
            Some information about the first name
          </sl-infotip>
        `}
        .scopedElements=${{ 'sl-icon': Icon, 'sl-infotip': Infotip }}>
      </sl-grid-column>
      <sl-grid-column path="lastName"></sl-grid-column>
      <sl-grid-column path="email"></sl-grid-column>
      <sl-grid-column
        .header=${() => html`
          <sl-icon name="home-blank"></sl-icon>
          <span>City</span>
        `}
        path="school.city"
        .scopedElements=${{ 'sl-icon': Icon }}>
      </sl-grid-column>
      <sl-grid-column
        .header=${() => html`
          <span>School</span>
          <sl-menu-button aria-label="School options" fill="ghost" size="sm">
            <sl-icon slot="button" name="ellipsis"></sl-icon>
            <sl-menu-item>Option 1</sl-menu-item>
            <sl-menu-item>Option 2</sl-menu-item>
            <sl-menu-item>Option 3</sl-menu-item>
          </sl-menu-button>
        `}
        path="school.name"
        .scopedElements=${{
          'sl-icon': Icon,
          'sl-menu-button': MenuButtonComponent,
          'sl-menu-item': MenuItem
        }}>
      </sl-grid-column>
    </sl-grid>
  `
};

export const KeyboardHeaderScroll: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows keyboard navigation through sortable column headers in a horizontally
      scrollable grid with a sticky selection column.
    </p>
    <sl-grid .items=${students} style="inline-size: 320px" no-skip-links>
      <sl-grid-selection-column sticky></sl-grid-selection-column>
      <sl-grid-sort-column grow="0" path="firstName" width="220"></sl-grid-sort-column>
      <sl-grid-sort-column grow="0" path="lastName" width="220"></sl-grid-sort-column>
      <sl-grid-sort-column grow="0" path="email" width="260"></sl-grid-sort-column>
      <sl-grid-sort-column grow="0" path="school.name" width="260"></sl-grid-sort-column>
    </sl-grid>
    <button type="button">Focus after grid</button>
  `
};

export const MenuButton: Story = {
  render: (_, { loaded: { students } }) => {
    const menuButtonRenderer: GridColumnDataRenderer<Student> = ({
      firstName,
      infix,
      lastName
    }) => {
      const fullName = [firstName, infix, lastName].filter(Boolean).join(' ');

      return html`
        <sl-menu-button aria-label=${`Options for ${fullName}`} fill="ghost" size="sm">
          <sl-icon slot="button" name="ellipsis"></sl-icon>
          <sl-menu-item>Do something with this student</sl-menu-item>
          <sl-menu-item>Something else</sl-menu-item>
          <hr />
          <sl-menu-item>Delete person</sl-menu-item>
        </sl-menu-button>
      `;
    };

    return html`
      <style>
        sl-grid::part(header menu-button) {
          /* Hide the column divider for the empty header. */
          background: var(--sl-elevation-surface-raised-alternative);
        }
      </style>
      <p>
        This example has a column with a custom <code>renderer</code> property that renders an
        <code>sl-menu-button</code> inside it. Make sure to add the
        <code>scopedElements</code> property to the column with the used custom elements. If you
        don't do this, the custom elements won't be rendered correctly.
      </p>
      <sl-grid .items=${students}>
        <sl-grid-column
          grow="3"
          header="Person"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        <sl-grid-column path="email"></sl-grid-column>
        <sl-grid-column
          grow="0"
          header="Actions"
          hide-header-text
          parts="menu-button"
          .renderer=${menuButtonRenderer}
          .scopedElements=${{
            'sl-icon': Icon,
            'sl-menu-button': MenuButtonComponent,
            'sl-menu-item': MenuItem
          }}
          width="48"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const NumberColumn: Story = {
  render: () => {
    const items = [
      { product: 'Notebook', quantity: 1200, price: 3.5, discount: 0.1 },
      { product: 'Fountain pen', quantity: 45, price: 129.95, discount: 0 },
      { product: 'Pencil case', quantity: 310, price: 14.25, discount: 0.25 },
      { product: 'Graphing calculator', quantity: 8, price: 1049, discount: 0.05 }
    ];

    return html`
      <p>
        Set <code>type="number"</code> on a column to format the numbers using the locale, align
        them to the end and render them with tabular numbers, so the digits line up. Use
        <code>formatOptions</code> to pass options to <code>Intl.NumberFormat</code>, for example to
        format a currency or a percentage. This works for every column type, such as the sort column
        below.
      </p>
      <sl-grid .items=${items} no-skip-links>
        <sl-grid-column header="Product" path="product"></sl-grid-column>
        <sl-grid-sort-column header="Quantity" path="quantity" type="number"></sl-grid-sort-column>
        <sl-grid-sort-column
          header="Price"
          path="price"
          type="number"
          .formatOptions=${{ style: 'currency', currency: 'EUR' }}></sl-grid-sort-column>
        <sl-grid-column
          header="Discount"
          path="discount"
          type="number"
          .formatOptions=${{ style: 'percent' }}></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const SkipLinks: Story = {
  render: (_, { loaded: { students } }) => {
    const linkRenderer: GridColumnDataRenderer<Student> = ({ email }) => {
      return html`<a href="mailto:${email}">${email}</a>`;
    };

    return html`
      <p>
        This example shows how, when using keyboard navigation, you can skip the grid and jump
        directly past it.
      </p>
      <sl-grid .items=${students} column-divider>
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        <sl-grid-column path="email" .renderer=${linkRenderer}></sl-grid-column>
        <sl-grid-column path="school.address"></sl-grid-column>
        <sl-grid-column path="school.city"></sl-grid-column>
      </sl-grid>
      <p>A paragraph that follows the table, with a <a href="#">link</a> in it.</p>
    `;
  }
};

export const LazyLoad: Story = {
  render: () => {
    interface Quote {
      id: string;
      quote: string;
      author: string;
    }

    interface QuotesResponse {
      quotes: Quote[];
      total: number;
      skip: number;
      limit: number;
    }

    const dataSource = new FetchListDataSource<Quote>({
      pageSize: 30,
      fetchPage: async ({ page, pageSize }) => {
        const response = await fetch(
          `https://dummyjson.com/quotes?skip=${page * pageSize}&limit=${pageSize}`
        );

        if (response.ok) {
          const { quotes, total } = (await response.json()) as QuotesResponse;

          return { items: quotes, totalItems: total };
        } else {
          throw new FetchListDataSourceError('Failed to fetch data', response);
        }
      }
    });

    return html`
      <p>
        This example shows how you can lazy load the data. It uses
        <code>FetchListDataSource</code> to lazy load quotes by famous people from a remote service.
        It initially will only load the data for the visible rows. If you scroll further down the
        page, it will load additional data as needed. It uses data from
        <a href="https://dummyjson.com" target="_blank">https://dummyjson.com</a>.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-column path="id" grow="0" width="50"></sl-grid-column>
        <sl-grid-column path="quote" grow="3"></sl-grid-column>
        <sl-grid-column path="author"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const Skeleton: Story = {
  render: () => {
    const avatarRenderer: GridColumnDataRenderer<Student> = item => {
      if (typeof item === 'symbol' && item === ListDataSourcePlaceholder) {
        return html`
          <div style="display: flex; align-items: center; gap: 0.25rem; inline-size: 100%">
            <sl-skeleton
              style="aspect-ratio: 1; block-size: var(--sl-size-300); inline-size: auto"
              variant="circle"></sl-skeleton>
            <sl-skeleton
              style="block-size: 18px; inline-size: ${Math.max(
                Math.random() * 100,
                30
              )}%"></sl-skeleton>
          </div>
        `;
      } else {
        const { firstName, infix, lastName, pictureUrl } = item;

        return html`
          <sl-avatar
            .displayName=${[firstName, infix, lastName].join(' ')}
            .pictureUrl=${pictureUrl}
            size="sm"></sl-avatar>
        `;
      }
    };

    const dataSource = new FetchListDataSource<Student>({
      pageSize: 30,
      fetchPage: async ({ page, pageSize }) => {
        const { students, total } = await getStudents({
          count: pageSize,
          startIndex: page * pageSize
        });

        // Simulate a slow response: wait for 5 seconds
        await new Promise(resolve => setTimeout(resolve, 5000));

        return { items: students, totalItems: total };
      },
      size: Math.floor(window.innerHeight / 30)
    });

    return html`
      <p>
        This example customizes the rendering of the student column to also handle loading states.
      </p>
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-column grow="0" header="Nr." path="studentNumber" width="120"></sl-grid-column>
        <sl-grid-column
          header="Student"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        <sl-grid-column header="School" path="school.name"></sl-grid-column>
      </sl-grid>
    `;
  }
};

export const ReorderColumns: Story = {
  render: (_, { loaded: { students } }) => {
    class GridReorderExample extends LitElement {
      @state() columns = [
        { path: 'fullName' },
        { path: 'email' },
        { path: 'group.name' },
        { path: 'school.name' }
      ];

      override render(): TemplateResult {
        return html`
          <p>
            This example demonstrates that when you reorder columns in a grid, the grid updates
            accordingly.
          </p>
          <sl-button-bar style="margin-block-end: 1rem">
            <sl-button @click=${this.onClick}>Reorder columns</sl-button>
          </sl-button-bar>
          <sl-grid .items=${students}>
            ${repeat(
              this.columns,
              column => column.path,
              column => html`<sl-grid-column .path=${column.path}></sl-grid-column>`
            )}
          </sl-grid>
        `;
      }

      onClick(): void {
        this.columns = [...this.columns.sort(() => Math.random() - 0.5)];
      }
    }

    try {
      customElements.define('grid-reorder-example', GridReorderExample);
    } catch {
      /* empty */
    }

    return html`<grid-reorder-example></grid-reorder-example>`;
  }
};
