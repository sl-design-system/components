import { provideResizeObserver } from '@lit-labs/virtualizer/polyfillLoaders/ResizeObserver.js';
import { Avatar } from '@sl-design-system/avatar';
import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import { type Checkbox } from '@sl-design-system/checkbox';
import '@sl-design-system/checkbox/register.js';
import { type Student, getStudents } from '@sl-design-system/example-data';
import { type StoryObj } from '@storybook/web-components-vite';
import { type CSSResultGroup, LitElement, type TemplateResult, css, html } from 'lit';
import { state } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import '.././register.js';
import { DeferredResizeObserver } from '../deferred-resize-observer.js';
import { avatarRenderer } from './story-utils.js';

type Story = StoryObj;

export default {
  title: 'Grid/Scrolling',
  parameters: {
    // Disables Chromatic's snapshotting on a story level
    chromatic: { disableSnapshot: true }
  },
  loaders: [async () => ({ students: (await getStudents()).students })]
};

export const Vertical: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows how vertical scrolling works with a large grid. Here there is no
      <code>overflow</code> on the grid itself, so you have to vertically scroll the page. By
      default, the header is sticky, so it will always be visible when scrolling. This is the
      default behavior, you don't have to set anything for this.
    </p>
    <sl-grid .items=${students}>
      <sl-grid-column grow="0" header="Nr." path="studentNumber"></sl-grid-column>
      <sl-grid-column
        grow="3"
        header="Student"
        path="fullName"
        .renderer=${avatarRenderer}
        .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
      <sl-grid-column path="email"></sl-grid-column>
    </sl-grid>
  `
};

export const VerticalOverflow: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows that by setting a <code>block-size</code> and <code>overflow</code> on the
      <code>sl-grid</code> element, you can create a scrollable container for the grid items. The
      header is still sticky, so it will always be visible at the top of the scroll container. This
      example also shows how you can have a border around the scroll container. You have to set this
      yourself. The <code>sl-grid</code> element does not have a border by default, so you have to
      use the <code>no-border</code> attribute and add a border yourself.
    </p>
    <style>
      sl-grid {
        block-size: 320px;
        border: var(--sl-size-borderWidth-default) solid var(--sl-color-border-plain);
        border-radius: var(--sl-size-borderRadius-default);
        overflow-y: auto;
      }
    </style>
    <sl-grid .items=${students} no-border>
      <sl-grid-column grow="0" header="Nr." path="studentNumber"></sl-grid-column>
      <sl-grid-column
        grow="3"
        header="Student"
        path="fullName"
        .renderer=${avatarRenderer}
        .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
      <sl-grid-column path="email"></sl-grid-column>
    </sl-grid>
  `
};

export const Both: Story = {
  render: (_, { loaded: { students } }) => {
    const columns = [
      'email',
      'group.name',
      'school.name',
      'school.address',
      'school.city',
      'school.country'
    ];

    const onAdd = () => {
      const count = document.querySelectorAll('sl-grid-column').length,
        column = document.createElement('sl-grid-column');

      column.path = columns[count - 1];
      document.querySelector('sl-grid')?.appendChild(column);
    };

    const onRemove = () => document.querySelector('sl-grid-column:last-of-type')?.remove();

    return html`
      <style>
        html {
          display: block;
        }
        body {
          padding-block-start: 0 !important;
        }
        p:first-of-type {
          margin-block-start: 0;
          padding-block-start: 1rem;
        }
        .cover {
          background: var(--sl-elevation-surface-base-default);
          block-size: 1rem;
          position: sticky;
          inset-block-start: 0;
          z-index: 2; /* Above the table, but below the focused skip link */
        }
        sl-grid::part(thead) {
          inset-block-start: 1rem;
        }
      </style>
      <p>
        This example shows how you can have a large grid where you can both scroll horizontally as
        well as vertically. Here there is no <code>overflow</code> on the grid itself, but when grid
        detects that the rows are wider than the grid itself, it will enable horizontal scrolling.
        Vertical scrolling is done via the page itself. Since you generally don't want to
        horizontally scroll the page but only the contents of the grid, horizontal scrolling is
        handled by the grid itself. It also will use the custom <code>sl-scrollbar</code> component
        for horizontal scrolling. That ensures that the horizontal scrollbar is always visible and
        not just when you've scrolled to the bottom of the page.
      </p>
      <p>
        This example also shows how you can make the grid header sticky at an offset from the top of
        the viewport. When you do this, you have to add a "cover" element to make sure that the rows
        are not visible when they've scrolled past the header.
      </p>
      <p>
        You can add and remove columns to show that the grid automatically adjusts the position of
        the custom scrollbar.
      </p>
      <sl-button-bar>
        <sl-button @click=${onAdd}>Add column</sl-button>
        <sl-button @click=${onRemove}>Remove column</sl-button>
      </sl-button-bar>
      <div class="cover"></div>
      <sl-grid .items=${students}>
        <sl-grid-column
          header="Student"
          .renderer=${avatarRenderer}
          .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        ${columns.map(c => html`<sl-grid-column path=${c}></sl-grid-column>`)}
      </sl-grid>
    `;
  }
};

export const BothSticky: Story = {
  render: (_, { loaded: { students } }) => html`
    <style>
      html {
        display: block;
      }
      body {
        padding-block-start: 0 !important;
      }
      p:first-of-type {
        margin-block-start: 0;
        padding-block-start: 1rem;
      }
      .cover {
        background: var(--sl-elevation-surface-base-default);
        block-size: 1rem;
        position: sticky;
        inset-block-start: 0;
        z-index: 2; /* Above the table, but below the focused skip link */
      }
      sl-grid::part(thead) {
        inset-block-start: 1rem;
      }
    </style>
    <p>
      This example shows a large grid where you can both scroll horizontally as well as vertically.
      It also has both a sticky header as well as sticky columns, and activates rows when you click
      them. You can make a column sticky by adding the <code>sticky</code> attribute. Note that this
      only works for columns at the start or end of the grid. You cannot have sticky columns in the
      middle of the grid.
    </p>
    <div class="cover"></div>
    <sl-grid .items=${students} row-action="activate">
      <sl-grid-selection-column sticky></sl-grid-selection-column>
      <sl-grid-column grow="0" header="Nr." path="studentNumber" sticky></sl-grid-column>
      <sl-grid-column path="group.name" sticky></sl-grid-column>
      <sl-grid-column
        grow="3"
        header="Student"
        path="fullName"
        .renderer=${avatarRenderer}
        .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
      <sl-grid-column path="email"></sl-grid-column>
      <sl-grid-column path="school.name"></sl-grid-column>
      <sl-grid-column path="school.address"></sl-grid-column>
      <sl-grid-column path="school.city"></sl-grid-column>
      <sl-grid-column path="school.country" sticky></sl-grid-column>
    </sl-grid>
  `
};

export const Horizontal: Story = {
  render: (_, { loaded: { students } }) => html`
    <p>
      This example shows how horizontal scrolling works with a large grid. There are only a few
      rows, so there is no need to vertically scroll. The grid will automatically detect that the
      rows are wider than the grid itself and will enable horizontal scrolling. There is nothing you
      need to do for this.
    </p>
    <style>
      html {
        display: block;
      }
    </style>
    <sl-grid .items=${(students as Student[]).slice(0, 5)}>
      <sl-grid-column grow="0" header="Nr." path="studentNumber"></sl-grid-column>
      <sl-grid-column
        grow="3"
        header="Student"
        path="fullName"
        .renderer=${avatarRenderer}
        .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
      <sl-grid-column path="email"></sl-grid-column>
      <sl-grid-column path="group.name"></sl-grid-column>
      <sl-grid-column path="school.name"></sl-grid-column>
      <sl-grid-column path="school.address"></sl-grid-column>
      <sl-grid-column path="school.city"></sl-grid-column>
      <sl-grid-column path="school.country"></sl-grid-column>
    </sl-grid>
  `
};

export const ResizeObserverErrors: Story = {
  render: (_, { loaded: { students } }) => {
    // Repeat the students to get a long list with rows of different heights.
    const items = Array.from({ length: 500 }, (_, index) => ({
      ...(students as Student[])[index % (students as Student[]).length],
      id: `${index}`,
      notes: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat((index * 7) % 5)
    }));

    class GridResizeObserverExample extends LitElement {
      static override styles: CSSResultGroup = css`
        output {
          display: block;
          font-variant-numeric: tabular-nums;
          margin-block: 1rem;
        }
        sl-button-bar {
          margin-block: 1rem;
        }
        sl-grid {
          block-size: 400px;
          border: var(--sl-size-borderWidth-default) solid var(--sl-color-border-plain);
          border-radius: var(--sl-size-borderRadius-default);
          overflow-y: auto;
        }
      `;

      /** Only count errors reported shortly after a scroll; the initial render is out of scope. */
      #lastScroll = Number.NEGATIVE_INFINITY;

      #onError = (event: ErrorEvent): void => {
        if (
          event.message.includes('ResizeObserver loop') &&
          performance.now() - this.#lastScroll < 100
        ) {
          this.errors++;
        }
      };

      #scrolling?: number;

      @state() deferred = true;

      @state() errors = 0;

      override connectedCallback(): void {
        super.connectedCallback();

        window.addEventListener('error', this.#onError);
      }

      override disconnectedCallback(): void {
        window.removeEventListener('error', this.#onError);
        this.#stopScrolling();

        // Other stories should not be affected by the choice made in this one.
        provideResizeObserver(DeferredResizeObserver);

        super.disconnectedCallback();
      }

      override render(): TemplateResult {
        return html`
          <p>
            This example counts the "ResizeObserver loop completed with undelivered notifications."
            errors that are reported while scrolling a grid with a fixed <code>block-size</code> and
            rows of different heights. Chrome does not log these errors to the console unless the
            application has a global error handler, hence the counter. By default the grid defers
            the resize observers of the virtualizer, which prevents the errors. Uncheck the checkbox
            to recreate the grid with the native <code>ResizeObserver</code> and compare.
          </p>
          <sl-checkbox ?checked=${this.deferred} @sl-change=${this.onToggle}>
            Defer the resize observers of the virtualizer
          </sl-checkbox>
          <sl-button-bar>
            <sl-button @click=${this.onAutoScroll}>Scroll automatically</sl-button>
            <sl-button @click=${this.onReset}>Reset counter</sl-button>
          </sl-button-bar>
          <output>Errors while scrolling: ${this.errors}</output>
          ${keyed(
            this.deferred,
            html`
              <sl-grid .items=${items} no-border @scroll=${this.onScroll}>
                <sl-grid-column grow="0" header="Nr." path="studentNumber"></sl-grid-column>
                <sl-grid-column
                  header="Student"
                  path="fullName"
                  .renderer=${avatarRenderer}
                  .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
                <sl-grid-column path="notes" width="320"></sl-grid-column>
              </sl-grid>
            `
          )}
        `;
      }

      onAutoScroll(): void {
        const grid = this.renderRoot.querySelector('sl-grid')!;
        let steps = 100;

        this.#stopScrolling();

        const step = (): void => {
          grid.scrollTop += 120;

          this.#scrolling = --steps ? requestAnimationFrame(step) : undefined;
        };

        step();
      }

      onReset(): void {
        this.errors = 0;
      }

      onScroll(): void {
        this.#lastScroll = performance.now();
      }

      onToggle(event: Event & { target: Checkbox }): void {
        this.#stopScrolling();
        this.deferred = !!event.target.checked;
        this.errors = 0;

        // The virtualizer creates its observers when it connects, so this needs a new grid.
        provideResizeObserver(this.deferred ? DeferredResizeObserver : ResizeObserver);
      }

      #stopScrolling(): void {
        if (this.#scrolling !== undefined) {
          cancelAnimationFrame(this.#scrolling);
          this.#scrolling = undefined;
        }
      }
    }

    try {
      customElements.define('grid-resize-observer-example', GridResizeObserverExample);
    } catch {
      /* empty */
    }

    return html`<grid-resize-observer-example></grid-resize-observer-example>`;
  }
};
