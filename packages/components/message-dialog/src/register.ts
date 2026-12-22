import { MessageDialog } from './message-dialog.js';

if (customElements.get('sl-message-dialog')) {
  console.error(
    'Unable to register <sl-message-dialog>: it has already been registered in the global custom element registry. ' +
      'The message dialog is meant to be registered only once, by the host application. ' +
      'Microfrontends should not import "@sl-design-system/message-dialog/register.js" themselves; ' +
      'they can import { MessageDialog } from "@sl-design-system/message-dialog" and call MessageDialog.show(), ' +
      'which uses the <sl-message-dialog> element that is already registered.'
  );
} else {
  customElements.define('sl-message-dialog', MessageDialog);
}
