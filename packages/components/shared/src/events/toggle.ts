// oxlint-disable-next-line typescript/no-explicit-any
export type SlToggleEvent<T = any> = CustomEvent<T>;

declare global {
  interface GlobalEventHandlersEventMap {
    // oxlint-disable-next-line typescript/no-explicit-any
    'sl-toggle': SlToggleEvent<any>;
  }
}
