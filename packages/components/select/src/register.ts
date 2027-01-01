import '@sl-design-system/listbox/register.js';
import { Select } from './select.js';

// `@sl-design-system/modern-select` can register the same tag name
if (!customElements.get('sl-select')) {
  customElements.define('sl-select', Select);
}
