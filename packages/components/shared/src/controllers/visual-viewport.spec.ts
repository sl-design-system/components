import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, html } from 'lit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VisualViewportController } from './visual-viewport.js';

class TestElement extends LitElement {
  controller = new VisualViewportController(this);

  override render(): TemplateResult {
    return html`<div part="target"></div>`;
  }
}

class TestElementWithTarget extends LitElement {
  controller = new VisualViewportController(this, {
    target: () => this.renderRoot.querySelector<HTMLElement>('[part="target"]')
  });

  override render(): TemplateResult {
    return html`<div part="target"></div>`;
  }
}

try {
  customElements.define('shared-visual-viewport-test', TestElement);
  customElements.define('shared-visual-viewport-target-test', TestElementWithTarget);
} catch {
  // Elements may already be defined in watch / repeated test runs
}

describe('VisualViewportController', () => {
  let el: TestElement,
    original: PropertyDescriptor | undefined,
    viewport: EventTarget & { height: number; offsetTop: number; scale: number };

  const blockEnd = (target: HTMLElement = el): string =>
      target.style.getPropertyValue('--_visual-viewport-block-end'),
    blockStart = (target: HTMLElement = el): string =>
      target.style.getPropertyValue('--_visual-viewport-block-start');

  beforeEach(async () => {
    // visualViewport is an own property of window, so keep it to put it back afterwards
    original = Object.getOwnPropertyDescriptor(window, 'visualViewport');

    // The keyboard is 300px high, and iOS scrolled the view up by 200px to show the focused field,
    // so the keyboard covers the bottom 100px of the page
    viewport = Object.assign(new EventTarget(), {
      height: document.documentElement.clientHeight - 300,
      offsetTop: 200,
      scale: 1
    });

    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });

    el = await fixture(html`<shared-visual-viewport-test></shared-visual-viewport-test>`);
  });

  afterEach(() => {
    if (original) {
      Object.defineProperty(window, 'visualViewport', original);
    } else {
      delete (window as { visualViewport?: unknown }).visualViewport;
    }
  });

  it('should not observe by default', () => {
    expect(el.controller.observing).to.be.false;
    expect(blockEnd()).to.equal('');
    expect(blockStart()).to.equal('');
  });

  it('should set the custom properties on the host when it starts observing', () => {
    el.controller.observe();

    expect(el.controller.observing).to.be.true;
    expect(blockEnd()).to.equal('100px');
    expect(blockStart()).to.equal('200px');
  });

  it('should follow the visual viewport when the keyboard closes', () => {
    el.controller.observe();

    viewport.height = document.documentElement.clientHeight;
    viewport.offsetTop = 0;
    viewport.dispatchEvent(new Event('resize'));

    expect(blockEnd()).to.equal('0px');
    expect(blockStart()).to.equal('0px');
  });

  it('should follow the visual viewport when it scrolls', () => {
    el.controller.observe();

    viewport.offsetTop = 250;
    viewport.dispatchEvent(new Event('scroll'));

    expect(blockEnd()).to.equal('50px');
    expect(blockStart()).to.equal('250px');
  });

  it('should remove the custom properties while zoomed in', () => {
    el.controller.observe();

    viewport.scale = 2;
    viewport.dispatchEvent(new Event('resize'));

    expect(blockEnd()).to.equal('');
    expect(blockStart()).to.equal('');
  });

  it('should keep the last values after it disconnects', () => {
    el.controller.observe();
    el.controller.disconnect();

    viewport.offsetTop = 0;
    viewport.dispatchEvent(new Event('resize'));

    expect(el.controller.observing).to.be.false;
    expect(blockEnd()).to.equal('100px');
    expect(blockStart()).to.equal('200px');
  });

  it('should stop observing when the host is disconnected', () => {
    el.controller.observe();
    el.remove();

    viewport.offsetTop = 0;
    viewport.dispatchEvent(new Event('resize'));

    expect(el.controller.observing).to.be.false;
    expect(blockEnd()).to.equal('100px');
  });

  it('should do nothing without visualViewport support', () => {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: null });

    el.controller.observe();

    expect(el.controller.observing).to.be.false;
    expect(blockEnd()).to.equal('');
  });

  it('should set the custom properties on the given target', async () => {
    const host = await fixture<TestElementWithTarget>(
        html`<shared-visual-viewport-target-test></shared-visual-viewport-target-test>`
      ),
      target = host.renderRoot.querySelector<HTMLElement>('[part="target"]')!;

    host.controller.observe();

    expect(blockEnd(target)).to.equal('100px');
    expect(blockStart(target)).to.equal('200px');
    expect(blockEnd(host)).to.equal('');
  });
});
