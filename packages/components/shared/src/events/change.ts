// oxlint-disable-next-line typescript/no-explicit-any
export type SlChangeEvent<T = any> = CustomEvent<T>;

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-change': SlChangeEvent;
  }
}
