import { type ReactiveControllerHost } from 'lit';
import { type SinonStub, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DockedToolbarController } from './docked-toolbar.js';

describe('DockedToolbarController', () => {
  const host = { addController: () => {} } as unknown as ReactiveControllerHost,
    controller = new DockedToolbarController(host, {
      toolbar: () => null,
      view: () => undefined
    });

  describe('system keyboard bar', () => {
    let maxTouchPoints: SinonStub, userAgent: SinonStub;

    beforeEach(() => {
      maxTouchPoints = stub(navigator, 'maxTouchPoints').value(0);
      userAgent = stub(navigator, 'userAgent');
    });

    afterEach(() => {
      maxTouchPoints.restore();
      userAgent.restore();
    });

    it('should be there on an iPhone', () => {
      userAgent.value('Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X)');

      expect(controller.hasSystemKeyboardBar).to.be.true;
    });

    it('should be there on an iPad, which looks like a Mac with a touch screen', () => {
      maxTouchPoints.value(5);
      userAgent.value('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');

      expect(controller.hasSystemKeyboardBar).to.be.true;
    });

    it('should not be there on a Mac', () => {
      userAgent.value('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');

      expect(controller.hasSystemKeyboardBar).to.be.false;
    });

    it('should not be there on Android', () => {
      maxTouchPoints.value(5);
      userAgent.value('Mozilla/5.0 (Linux; Android 16; Pixel 10)');

      expect(controller.hasSystemKeyboardBar).to.be.false;
    });
  });
});
