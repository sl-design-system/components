/**
 * The part of the `Capacitor` global used here. The native runtime of an app puts it on the window,
 * so Capacitor is not a dependency of this package.
 */
export interface CapacitorGlobal {
  getPlatform(): string;
  isNativePlatform(): boolean;
  isPluginAvailable(name: string): boolean;
}

/** Returns the Capacitor runtime when the page runs in a native app, not in a browser. */
export const getNativeCapacitor = (): CapacitorGlobal | undefined => {
  const { Capacitor } = globalThis as { Capacitor?: CapacitorGlobal };

  return Capacitor?.isNativePlatform() ? Capacitor : undefined;
};
