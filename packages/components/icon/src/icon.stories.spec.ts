import { nothing, render } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import meta from './icon.stories.js';

describe('icon size story', () => {
  const containers: HTMLElement[] = [];

  const mount = () => {
    const container = document.createElement('div');
    containers.push(container);
    document.body.append(container);
    render(meta.render({ icons: [] }), container);
    return container;
  };

  afterEach(() => {
    containers.splice(0).forEach(container => {
      render(nothing, container);
      container.remove();
    });
    vi.restoreAllMocks();
  });

  it('should cancel the pending frame when unmounted before observation starts', async () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame'),
      observe = vi.spyOn(ResizeObserver.prototype, 'observe'),
      container = mount();

    render(nothing, container);
    await new Promise(requestAnimationFrame);

    expect(cancel).toHaveBeenCalledOnce();
    expect(observe).not.toHaveBeenCalled();
  });

  it('should disconnect each grid independently and keep the remaining labels updated', async () => {
    const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect'),
      first = mount(),
      second = mount();

    await new Promise(requestAnimationFrame);

    const icon = second.querySelector<HTMLElement>('section.copyable sl-icon'),
      label = second.querySelector('span.icon-size');
    expect(icon).toBeTruthy();
    expect(label?.textContent).toMatch(/^\d+(\.\d+)?px × \d+(\.\d+)?px$/);

    render(nothing, first);
    expect(disconnect).toHaveBeenCalledOnce();

    icon!.style.inlineSize = '37px';
    await expect.poll(() => label?.textContent).toBe('37px × 37px');

    render(nothing, second);
    expect(disconnect).toHaveBeenCalledTimes(2);
  });

  it('should wrap icons and stack measurements in a narrow canvas', async () => {
    const body = document.body,
      originalGroup = body.getAttribute('data-user-group');

    try {
      body.setAttribute('data-user-group', 'early');
      const container = mount();
      container.style.width = '320px';
      await new Promise(requestAnimationFrame);

      const grid = container.querySelector<HTMLElement>('.icon-grid')!,
        sections = grid.querySelectorAll<HTMLElement>('section.copyable'),
        largest = sections[sections.length - 1],
        icons = largest.querySelectorAll<HTMLElement>('sl-icon'),
        heading = largest.previousElementSibling!,
        measurement = largest.nextElementSibling!;

      expect(
        Array.from(icons).reduce((width, icon) => width + icon.getBoundingClientRect().width, 0) +
          3 * 8
      ).toBeGreaterThan(320);

      for (const width of [240, 320, 600]) {
        container.style.width = `${width}px`;
        expect(grid.scrollWidth).toBeLessThanOrEqual(grid.clientWidth);

        for (const section of sections) {
          const heading = section.previousElementSibling!,
            measurement = section.nextElementSibling!;

          expect(section.getBoundingClientRect().top).toBeGreaterThanOrEqual(
            heading.getBoundingClientRect().bottom
          );
          expect(measurement.getBoundingClientRect().top).toBeGreaterThanOrEqual(
            section.getBoundingClientRect().bottom
          );
          expect(measurement.getBoundingClientRect().right).toBeLessThanOrEqual(
            grid.getBoundingClientRect().right
          );
          expect(measurement.scrollWidth).toBeLessThanOrEqual(measurement.clientWidth);
          expect(measurement.textContent).toMatch(/size:\s*\d+(\.\d+)?px × \d+(\.\d+)?px/);
        }
      }

      container.style.width = '320px';
      expect(icons[3].getBoundingClientRect().top).toBeGreaterThan(
        icons[0].getBoundingClientRect().top
      );

      container.style.width = '900px';
      expect(icons[3].getBoundingClientRect().top).toBe(icons[0].getBoundingClientRect().top);
      expect(largest.getBoundingClientRect().left).toBeGreaterThan(
        heading.getBoundingClientRect().right
      );
      expect(measurement.getBoundingClientRect().left).toBeGreaterThan(
        largest.getBoundingClientRect().right
      );
    } finally {
      if (originalGroup === null) body.removeAttribute('data-user-group');
      else body.setAttribute('data-user-group', originalGroup);
    }
  });
});
