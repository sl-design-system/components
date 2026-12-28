import { afterEach, describe, expect, it } from 'vitest';
import { getNativeCapacitor } from './capacitor.js';

const globals = globalThis as { Capacitor?: object };

describe('getNativeCapacitor', () => {
  afterEach(() => {
    delete globals.Capacitor;
  });

  it('should return nothing without Capacitor', () => {
    expect(getNativeCapacitor()).to.be.undefined;
  });

  it('should return nothing when Capacitor runs in a browser', () => {
    globals.Capacitor = { isNativePlatform: () => false };

    expect(getNativeCapacitor()).to.be.undefined;
  });

  it('should return Capacitor in a native app', () => {
    globals.Capacitor = { isNativePlatform: () => true };

    expect(getNativeCapacitor()).to.equal(globals.Capacitor);
  });
});
