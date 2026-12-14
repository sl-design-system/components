import { type ListDataSourceDataItem } from '@sl-design-system/data-source';
import { type Path, type PathKeys, getValueByPath, setValueByPath } from '@sl-design-system/shared';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { TextField } from '@sl-design-system/text-field';
import { type TemplateResult, html } from 'lit';
import { GridColumn, type GridColumnType } from './column.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-grid-text-field-column': GridTextFieldColumn;
  }
}

// oxlint-disable-next-line typescript/no-explicit-any
export class GridTextFieldColumn<T = any> extends GridColumn<T> {
  /** @internal */
  override get baseScopedElements(): Record<string, typeof HTMLElement> {
    return { 'sl-text-field': TextField };
  }

  /** @internal This column renders a text field, so `type` does not apply. */
  override get computedType(): GridColumnType | undefined {
    return undefined;
  }

  override renderData(item: ListDataSourceDataItem<T>): TemplateResult {
    return html`
      <td part="data text-field">
        <sl-text-field
          @sl-change=${(event: SlChangeEvent<string>) => this.#onChange(event, item.data)}
          aria-label=${this.getFormControlLabel(item.data)}
          .value=${getValueByPath(item.data, this.path!)}></sl-text-field>
      </td>
    `;
  }

  #onChange(event: SlChangeEvent<string>, item: T): void {
    setValueByPath(item, this.path!, event.detail as Path<T, PathKeys<T>>);
  }
}
