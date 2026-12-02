import { type ListDataSourceDataItem } from '@sl-design-system/data-source';
import { Option } from '@sl-design-system/listbox';
import { Select } from '@sl-design-system/select';
import { type Path, type PathKeys, getValueByPath, setValueByPath } from '@sl-design-system/shared';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';
import { GridColumn } from './column.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-grid-select-column': GridSelectColumn;
  }
}

/** @customElement sl-grid-select-column */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class GridSelectColumn<T = any> extends GridColumn<T> {
  /** @internal */
  override get baseScopedElements(): Record<string, typeof HTMLElement> {
    return {
      'sl-option': Option,
      'sl-select': Select
    };
  }

  /** The options for the select. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  @property({ type: Array }) options?: Array<{ label: string; value: any }> | string[];

  override renderData(item: ListDataSourceDataItem<T>): TemplateResult {
    return html`
      <td part="data select delegate-focus">
        <sl-select
          @sl-change=${(event: SlChangeEvent) => this.#onChange(event, item.data)}
          aria-label=${this.getFormControlLabel(item.data)}
          .value=${getValueByPath(item.data, this.path!)}>
          ${this.options?.map(option =>
            typeof option === 'string'
              ? html`<sl-option .value=${option}>${option}</sl-option>`
              : html`<sl-option .value=${option.value}>${option.label}</sl-option>`
          )}
        </sl-select>
      </td>
    `;
  }

  #onChange(event: SlChangeEvent, item: T): void {
    setValueByPath(item, this.path!, event.detail as Path<T, PathKeys<T>>);
  }
}
