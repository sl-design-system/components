import './code-component';
import './navigation';
import './slds-components';

// Load the polyfill for ariaNotify() if needed (e.g. Safari < 27)
if (!('ariaNotify' in Element.prototype)) {
  await import('@github/arianotify-polyfill');
}
