import { msg } from '@lit/localize';
import {
  type ListDataSourceDataItem,
  ListDataSourcePlaceholder
} from '@sl-design-system/data-source';
import { type Path, type PathKeys, getValueByPath, setValueByPath } from '@sl-design-system/shared';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { TextField } from '@sl-design-system/text-field';
import { type PropertyValues, type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { GridColumn, type GridColumnType } from './column.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-grid-text-field-column': GridTextFieldColumn;
  }
}

// oxlint-disable-next-line typescript/no-explicit-any
export class GridTextFieldColumn<T = any> extends GridColumn<T> {
  /** Hint shown in an empty field and on its edit button in arrow navigation mode. */
  @property() placeholder?: string;

  /** @internal */
  override get baseScopedElements(): Record<string, typeof HTMLElement> {
    return { 'sl-text-field': TextField };
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('placeholder')) {
      this.grid?.requestUpdate();
    }
  }

  /** @internal This column renders a text field, so `type` does not apply. */
  override get computedType(): GridColumnType | undefined {
    return undefined;
  }

  override renderData(item: ListDataSourceDataItem<T>): TemplateResult {
    const classes = this.getClasses(item.data),
      labelledBy =
        this.groupHeaderIds.length > 0
          ? [...this.groupHeaderIds, this.headerCellId].join(' ')
          : undefined,
      value = getValueByPath(item.data, this.path!);
    if (this.grid?.arrowNavigation) {
      const unavailable = item.id === ListDataSourcePlaceholder,
        text = String(value ?? '').trim(),
        hint = unavailable ? undefined : this.placeholder,
        label = text || hint || msg('Edit empty cell', { id: 'sl.grid.editEmptyCell' });
      return html`
        <td
          aria-colindex=${String(this.columnIndex)}
          aria-labelledby=${ifDefined(labelledBy)}
          class=${ifDefined(classes.join(' ') || undefined)}
          data-grid-column=${this.headerCellId}
          headers=${this.headerIds}
          part="data text-field"
          role="gridcell">
          <sl-button
            .ariaDisabled=${unavailable ? 'true' : null}
            aria-describedby="grid-edit-instructions"
            aria-label=${label}
            data-grid-edit
            fill="ghost">
            ${!text && hint ? html`<span part="placeholder">${hint}</span>` : text}
          </sl-button>
          <sl-text-field
            @sl-grid-edit-commit=${(event: Event) => {
              this.#setValue(item.data, (event.currentTarget as TextField).value ?? '');
              this.grid?.requestUpdate();
            }}
            aria-label=${this.getFormControlLabel(item.data)}
            data-grid-editor
            ?disabled=${unavailable}
            hidden
            placeholder=${ifDefined(hint)}
            .value=${String(value ?? '')}></sl-text-field>
        </td>
      `;
    }
    return html`
      <td
        aria-colindex=${String(this.columnIndex)}
        aria-labelledby=${ifDefined(labelledBy)}
        class=${ifDefined(classes.join(' ') || undefined)}
        headers=${this.headerIds}
        part="data text-field"
        role="cell">
        <sl-text-field
          @sl-change=${(event: SlChangeEvent<string>) => this.#onChange(event, item.data)}
          aria-label=${this.getFormControlLabel(item.data)}
          placeholder=${ifDefined(this.placeholder)}
          .value=${value}></sl-text-field>
      </td>
    `;
  }

  #onChange(event: SlChangeEvent<string>, item: T): void {
    this.#setValue(item, event.detail);
  }

  #setValue(item: T, value: string): void {
    setValueByPath(item, this.path!, value as Path<T, PathKeys<T>>);
  }
}
