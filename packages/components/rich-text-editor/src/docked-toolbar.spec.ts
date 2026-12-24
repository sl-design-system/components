import { type ReactiveControllerHost } from 'lit';
import { stub } from 'sinon';
import { afterEach, describe, expect, it } from 'vitest';
import { DockedToolbarController } from './docked-toolbar.js';

const globals = globalThis as { Capacitor?: object };

/** Pretends to run in Capacitor, with the given plugins installed. */
const fakeCapacitor = (platform: 'android' | 'ios' | 'web', plugins: string[] = []): void => {
  globals.Capacitor = {
    getPlatform: () => platform,
    isNativePlatform: () => platform !== 'web',
    isPluginAvailable: (name: string) => plugins.includes(name)
  };
};

describe('DockedToolbarController', () => {
  const host = { addController: () => {} } as unknown as ReactiveControllerHost,
    controller = new DockedToolbarController(host, {
      toolbar: () => null,
      view: () => undefined
    });

  const pretendIPhone = () =>
    stub(navigator, 'userAgent').get(
      () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X)'
    );

  afterEach(() => {
    delete globals.Capacitor;
  });

  describe('system keyboard bar', () => {
    it('should be there in a native iOS app', () => {
      fakeCapacitor('ios');

      expect(controller.hasSystemKeyboardBar).to.be.true;
    });

    it('should not be there in a native iOS app with the Keyboard plugin', () => {
      const userAgent = pretendIPhone();

      try {
        fakeCapacitor('ios', ['Keyboard']);

        expect(controller.hasSystemKeyboardBar).to.be.false;
      } finally {
        userAgent.restore();
      }
    });

    it('should not be there in a native Android app', () => {
      fakeCapacitor('android');

      expect(controller.hasSystemKeyboardBar).to.be.false;
    });

    it('should follow the browser on the web', () => {
      const userAgent = pretendIPhone();

      try {
        expect(controller.hasSystemKeyboardBar).to.be.true;

        fakeCapacitor('web');

        expect(controller.hasSystemKeyboardBar).to.be.true;
      } finally {
        userAgent.restore();
      }
    });
  });
});
