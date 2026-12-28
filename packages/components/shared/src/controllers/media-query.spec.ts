import { fixture, oneEvent } from '@sl-design-system/vitest-browser-lit';
import { LitElement, html, nothing } from 'lit';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { MediaQueryController, type SlMediaQueryChangeEvent } from './media-query.js';

class MqcHost extends LitElement {
  internals = this.attachInternals();
  mqc = new MediaQueryController(this, this.internals);

  /** Number of times the host has rendered, used to assert update requests. */
  renderCount = 0;

  /** Whether the host last updated for mobile. */
  renderedMobile?: boolean;

  override render() {
    this.renderCount++;

    return nothing;
  }

  override updated(): void {
    this.renderedMobile = this.mqc.mobile;
  }
}

class MqcHostNoInternals extends LitElement {
  mqc = new MediaQueryController(this);

  override render() {
    return nothing;
  }
}

try {
  customElements.define('mqc-host', MqcHost);
  customElements.define('mqc-host-no-internals', MqcHostNoInternals);
} catch {
  // Elements may already be defined in watch / repeated test runs
}

/** Resize the viewport, then mount a fresh host so its initial state matches the viewport. */
async function mount(width: number, height = 800): Promise<MqcHost> {
  await page.viewport(width, height);

  return await fixture<MqcHost>(html`<mqc-host></mqc-host>`);
}

describe('MediaQueryController', () => {
  afterEach(async () => {
    // Restore the default viewport defined in vitest.config.ts.
    await page.viewport(1024, 768);
  });

  describe('breakpoints', () => {
    it('should match mobile when the viewport is 600px or narrower', async () => {
      const el = await mount(400);

      expect(el.mqc.mobile).to.be.true;
      expect(el.mqc.tablet).to.be.false;
      expect(el.mqc.desktop).to.be.false;
      expect(el.mqc.digiboard).to.be.false;
    });

    it('should match tablet when the viewport is between 601px and 900px', async () => {
      const el = await mount(800);

      expect(el.mqc.mobile).to.be.false;
      expect(el.mqc.tablet).to.be.true;
      expect(el.mqc.desktop).to.be.false;
      expect(el.mqc.digiboard).to.be.false;
    });

    it('should match desktop when the viewport is between 901px and 1200px', async () => {
      const el = await mount(1024);

      expect(el.mqc.mobile).to.be.false;
      expect(el.mqc.tablet).to.be.false;
      expect(el.mqc.desktop).to.be.true;
      expect(el.mqc.digiboard).to.be.false;
    });

    it('should match digiboard when the viewport is wider than 1200px', async () => {
      const el = await mount(1400);

      expect(el.mqc.mobile).to.be.false;
      expect(el.mqc.tablet).to.be.false;
      expect(el.mqc.desktop).to.be.false;
      expect(el.mqc.digiboard).to.be.true;
    });
  });

  describe('breakpoint boundaries', () => {
    it('should treat exactly 600px as mobile', async () => {
      const el = await mount(600);

      expect(el.mqc.mobile).to.be.true;
      expect(el.mqc.tablet).to.be.false;
    });

    it('should treat 601px as tablet', async () => {
      const el = await mount(601);

      expect(el.mqc.mobile).to.be.false;
      expect(el.mqc.tablet).to.be.true;
    });

    it('should treat exactly 900px as tablet', async () => {
      const el = await mount(900);

      expect(el.mqc.tablet).to.be.true;
      expect(el.mqc.desktop).to.be.false;
    });

    it('should treat 901px as desktop', async () => {
      const el = await mount(901);

      expect(el.mqc.tablet).to.be.false;
      expect(el.mqc.desktop).to.be.true;
    });

    it('should treat exactly 1200px as desktop', async () => {
      const el = await mount(1200);

      expect(el.mqc.desktop).to.be.true;
      expect(el.mqc.digiboard).to.be.false;
    });

    it('should treat 1201px as digiboard', async () => {
      const el = await mount(1201);

      expect(el.mqc.desktop).to.be.false;
      expect(el.mqc.digiboard).to.be.true;
    });
  });

  describe('custom states', () => {
    it('should reflect the matching device as a custom state on the host', async () => {
      const el = await mount(400);

      expect(el.matches(':state(mobile)')).to.be.true;
      expect(el.matches(':state(tablet)')).to.be.false;
      expect(el.matches(':state(desktop)')).to.be.false;
      expect(el.matches(':state(digiboard)')).to.be.false;
    });

    it('should update the custom state when the breakpoint changes', async () => {
      const el = await mount(400);
      expect(el.matches(':state(mobile)')).to.be.true;

      const event = oneEvent(el, 'sl-media-query-change');
      await page.viewport(1024, 800);
      await event;

      expect(el.matches(':state(mobile)')).to.be.false;
      expect(el.matches(':state(desktop)')).to.be.true;
    });

    it('should not throw when no element internals are provided', async () => {
      await page.viewport(400, 800);
      const el = await fixture<MqcHostNoInternals>(
        html`<mqc-host-no-internals></mqc-host-no-internals>`
      );

      expect(el.mqc.mobile).to.be.true;
    });

    it('should set the custom state when created on a connected host', async () => {
      await page.viewport(400, 800);
      const el = await fixture<MqcHostNoInternals>(
        html`<mqc-host-no-internals></mqc-host-no-internals>`
      );
      const internals = el.attachInternals();

      new MediaQueryController(el, internals);

      expect(el.matches(':state(mobile)')).to.be.true;
    });
  });

  describe('change events', () => {
    it('should dispatch sl-media-query-change when the breakpoint changes', async () => {
      const el = await mount(400);

      const event = oneEvent(el, 'sl-media-query-change') as Promise<SlMediaQueryChangeEvent>;
      await page.viewport(1400, 800);
      const { detail } = await event;

      expect(detail.mobile).to.be.false;
      expect(detail.tablet).to.be.false;
      expect(detail.desktop).to.be.false;
      expect(detail.digiboard).to.be.true;
    });

    it('should not dispatch sl-media-query-change for the initial state', async () => {
      let dispatched = false;

      await page.viewport(400, 800);

      // Listen before connecting, so an event dispatched while connecting is caught as well
      const el = document.createElement('mqc-host') as MqcHost;
      el.addEventListener('sl-media-query-change', () => (dispatched = true));
      document.body.append(el);

      try {
        await el.updateComplete;

        // Wait a macrotask so any debounced initial dispatch would have fired.
        await new Promise(resolve => setTimeout(resolve));

        expect(dispatched).to.be.false;
      } finally {
        el.remove();
      }
    });

    it('should request a host update when the breakpoint changes', async () => {
      const el = await mount(400);
      await el.updateComplete;
      const before = el.renderCount;

      const event = oneEvent(el, 'sl-media-query-change');
      await page.viewport(1024, 800);
      await event;
      await el.updateComplete;

      expect(el.renderCount).to.be.greaterThan(before);
    });

    it('should render before the next media query listener runs', async () => {
      const el = await mount(400);
      await el.updateComplete;

      // Registered after the controller's listener; microtasks, such as Lit's update, run in between
      const mql = window.matchMedia('(width <= 600px)'),
        changed = new Promise<{ mobile: boolean; renderedMobile?: boolean }>(resolve => {
          mql.addEventListener(
            'change',
            () =>
              resolve({ mobile: el.matches(':state(mobile)'), renderedMobile: el.renderedMobile }),
            { once: true }
          );
        });

      await page.viewport(1024, 800);

      expect(await changed).to.deep.equal({ mobile: false, renderedMobile: false });
    });
  });
});
