import { type ListDataSourceDataItem } from '@sl-design-system/data-source';
import { type Path, type PathKeys, getValueByPath, setValueByPath } from '@sl-design-system/shared';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { TextField } from '@sl-design-system/text-field';
import { type PropertyValues, type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';
import { GridColumn } from './column.js';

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

  /** The maximum number of characters the user can enter in the text fields. */
  @property({ type: Number, attribute: 'maxlength' }) maxLength?: number;

  /** Whether a value is required in the text fields; an empty value fails validation. */
  @property({ type: Boolean }) required?: boolean;

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('maxLength') || changes.has('required')) {
      // The cells are rendered by the grid, so it needs to re-render the existing text fields
      this.grid?.requestUpdate();
    }
  }

  override renderData(item: ListDataSourceDataItem<T>): TemplateResult {
    return html`
      <td part="data text-field">
        <sl-text-field
          @sl-change=${(event: SlChangeEvent<string>) => this.#onChange(event, item.data)}
          aria-label=${this.getFormControlLabel(item.data)}
          .maxLength=${this.maxLength}
          ?required=${this.required}
          .value=${getValueByPath(item.data, this.path!)}></sl-text-field>
      </td>
    `;
  }

  #onChange(event: SlChangeEvent<string>, item: T): void {
    setValueByPath(item, this.path!, event.detail as Path<T, PathKeys<T>>);
  }
}
