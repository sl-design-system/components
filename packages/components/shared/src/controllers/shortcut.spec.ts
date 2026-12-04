import { type ReactiveController, type ReactiveControllerHost } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShortcutController } from './shortcut.js';

const mockHost = {
  addController: vi.fn<(controller: ReactiveController) => void>(),
  removeController: vi.fn<(controller: ReactiveController) => void>()
} as unknown as ReactiveControllerHost & HTMLElement;

function createController(): ShortcutController {
  return new ShortcutController(mockHost);
}

function mockPlatform(platform: string): void {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
}

describe('ShortcutController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('renderAsLabel', () => {
    describe('on Mac', () => {
      beforeEach(() => mockPlatform('MacIntel'));

      it('should render $mod as ⌘', () => {
        expect(createController().renderAsLabel('$mod+k')).toBe('⌘k');
      });

      it('should render Shift as ⇧', () => {
        expect(createController().renderAsLabel('Shift+k')).toBe('⇧k');
      });

      it('should render Control as ⌃', () => {
        expect(createController().renderAsLabel('Control+k')).toBe('⌃k');
      });

      it('should render Alt as ⌥', () => {
        expect(createController().renderAsLabel('Alt+k')).toBe('⌥k');
      });

      it('should render combined modifiers', () => {
        expect(createController().renderAsLabel('$mod+Shift+k')).toBe('⌘⇧k');
      });

      it('should strip Key prefix from key names', () => {
        expect(createController().renderAsLabel('$mod+KeyK')).toBe('⌘K');
      });

      it('should strip Digit prefix from key names', () => {
        expect(createController().renderAsLabel('$mod+Digit1')).toBe('⌘1');
      });
    });

    describe('on non-Mac', () => {
      beforeEach(() => mockPlatform('Win32'));

      it('should render $mod as ⌃', () => {
        expect(createController().renderAsLabel('$mod+k')).toBe('⌃k');
      });

      it('should render Shift as ⇧', () => {
        expect(createController().renderAsLabel('Shift+k')).toBe('⇧k');
      });

      it('should render Control as ⌃', () => {
        expect(createController().renderAsLabel('Control+k')).toBe('⌃k');
      });

      it('should render Alt as ⌥', () => {
        expect(createController().renderAsLabel('Alt+k')).toBe('⌥k');
      });

      it('should render combined modifiers', () => {
        expect(createController().renderAsLabel('$mod+Shift+k')).toBe('⌃⇧k');
      });
    });
  });

  describe('renderAsText', () => {
    describe('on Mac', () => {
      beforeEach(() => mockPlatform('MacIntel'));

      it('should render $mod as Meta', () => {
        expect(createController().renderAsText('$mod+k')).toBe('Meta+k');
      });

      it('should pass through Shift unchanged', () => {
        expect(createController().renderAsText('Shift+k')).toBe('Shift+k');
      });

      it('should pass through Control unchanged', () => {
        expect(createController().renderAsText('Control+k')).toBe('Control+k');
      });

      it('should strip Key prefix from key names', () => {
        expect(createController().renderAsText('$mod+KeyK')).toBe('Meta+K');
      });

      it('should strip Digit prefix from key names', () => {
        expect(createController().renderAsText('$mod+Digit1')).toBe('Meta+1');
      });
    });

    describe('on non-Mac', () => {
      beforeEach(() => mockPlatform('Win32'));

      it('should render $mod as Ctrl', () => {
        expect(createController().renderAsText('$mod+k')).toBe('Ctrl+k');
      });

      it('should render combined modifiers', () => {
        expect(createController().renderAsText('$mod+Shift+k')).toBe('Ctrl+Shift+k');
      });
    });
  });
});
