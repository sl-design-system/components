import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, css, html } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { ComponentAnatomyItem } from './component-anatomy-item.js';
import { ComponentAnatomy } from './component-anatomy.js';

/** A stand-in component with a light DOM label, a slotted icon and a shadow `button` part. */
class TestTarget extends LitElement {
  static override styles = css`
    :host {
      display: inline-block;
    }

    [part='button'] {
      align-items: center;
      block-size: 48px;
      display: flex;
      gap: 8px;
      inline-size: 200px;
      justify-content: center;
    }

    .shadow-only {
      display: inline-block;
      inline-size: 8px;
      block-size: 8px;
    }
  `;

  override render(): TemplateResult {
    return html`
      <div part="button">
        <span class="shadow-only"></span>
        <slot></slot>
      </div>
    `;
  }
}

/** A stand-in for a component nested inside the target, with a part in its own shadow root. */
class TestNested extends LitElement {
  override render(): TemplateResult {
    return html`
      <span class="deep" style="display: inline-block; inline-size: 8px; block-size: 8px"></span>
    `;
  }
}

try {
  customElements.define('test-anatomy-nested', TestNested);
  customElements.define('doc-component-anatomy', ComponentAnatomy);
  customElements.define('doc-component-anatomy-item', ComponentAnatomyItem);
  customElements.define('test-anatomy-target', TestTarget);
} catch {
  /* empty */
}

/** Waits until the markers have been measured and rendered. */
const settle = async (el: ComponentAnatomy): Promise<void> => {
  await el.updateComplete;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await el.updateComplete;
};

const markersOf = (el: ComponentAnatomy) =>
  Array.from(el.renderRoot.querySelectorAll<HTMLElement>('.marker')).map(m =>
    m.textContent?.trim()
  );

describe('doc-component-anatomy', () => {
  let el: ComponentAnatomy, items: ComponentAnatomyItem[];

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target>
            <i class="icon" style="display: inline-block; inline-size: 16px; block-size: 16px"></i>
            <span>Label</span>
          </test-anatomy-target>

          <doc-component-anatomy-item selector="span" heading="Text label" optional>
            The label.
          </doc-component-anatomy-item>
          <doc-component-anatomy-item selector="::part(button)" heading="Container">
            The container.
          </doc-component-anatomy-item>
          <doc-component-anatomy-item selector=".icon" heading="Icon"
            >The icon.</doc-component-anatomy-item
          >
        </doc-component-anatomy>
      `);
      items = Array.from(el.querySelectorAll<ComponentAnatomyItem>('doc-component-anatomy-item'));

      await settle(el);
    });

    it('should number the items in order', () => {
      expect(items.map(item => item.number)).to.deep.equal([1, 2, 3]);
      expect(
        items.map(item => item.renderRoot.querySelector('.number')?.textContent?.trim())
      ).to.deep.equal(['1', '2', '3']);
    });

    it('should render a marker for each item', () => {
      expect(markersOf(el).sort()).to.deep.equal(['1', '2', '3']);
    });

    it('should render a line for each marker', () => {
      expect(el.renderRoot.querySelectorAll('.lines path')).to.have.length(3);
    });

    it('should hide the markers and lines from assistive technology', () => {
      expect(el.renderRoot.querySelector('.overlay')?.getAttribute('aria-hidden')).to.equal('true');
    });

    it('should render the legend as a list', () => {
      expect(el.renderRoot.querySelector('.legend')?.getAttribute('role')).to.equal('list');
      expect(items[0].internals.role).to.equal('listitem');
    });

    it('should resolve all items', () => {
      expect(items.every(item => item.resolved)).to.be.true;
      expect(console.warn).not.toHaveBeenCalled();
    });

    it('should show whether an item is optional', () => {
      const optional = (item: ComponentAnatomyItem) =>
        item.renderRoot.querySelector('.optional')?.textContent?.replace(/\s+/g, ' ').trim();

      expect(optional(items[0])).to.equal('Optional: Yes');
      expect(optional(items[1])).to.equal('Optional: No');
    });

    it('should place the marker of a part that covers the whole component below it', () => {
      const container = el.markers.find(m => m.number === 2)!;

      expect(container.side).to.equal('below');
    });

    it('should place markers of parts in the top half above the component', () => {
      expect(el.markers.find(m => m.number === 1)!.side).to.equal('above');
      expect(el.markers.find(m => m.number === 3)!.side).to.equal('above');
    });

    it('should renumber when an item is removed', async () => {
      items[0].remove();
      await settle(el);

      expect(items[1].number).to.equal(1);
      expect(items[2].number).to.equal(2);
      expect(markersOf(el).sort()).to.deep.equal(['1', '2']);
    });

    it('should renumber when an item is added', async () => {
      const item = document.createElement('doc-component-anatomy-item') as ComponentAnatomyItem;
      item.selector = ':host';
      el.prepend(item);
      await settle(el);

      expect(item.number).to.equal(1);
      expect(items.map(i => i.number)).to.deep.equal([2, 3, 4]);
    });

    it('should redraw when the selector of an item changes', async () => {
      items[2].selector = '.does-not-exist';
      await items[2].updateComplete;
      await settle(el);

      expect(markersOf(el).sort()).to.deep.equal(['1', '2']);
      expect(items[2].resolved).to.be.false;
    });
  });

  describe('list slot', () => {
    it('should put items in the list slot', async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target><span>Label</span></test-anatomy-target>
          <doc-component-anatomy-item selector="span"></doc-component-anatomy-item>
        </doc-component-anatomy>
      `);
      await settle(el);

      const item = el.querySelector<ComponentAnatomyItem>('doc-component-anatomy-item')!,
        slot = el.renderRoot.querySelector<HTMLSlotElement>('slot[name="list"]')!;

      expect(item.getAttribute('slot')).to.equal('list');
      expect(slot.assignedElements()).to.deep.equal([item]);
      expect(markersOf(el)).to.deep.equal(['1']);
    });

    it('should keep an explicit slot', async () => {
      const item = await fixture<ComponentAnatomyItem>(
        html`<doc-component-anatomy-item slot="other"></doc-component-anatomy-item>`
      );

      expect(item.getAttribute('slot')).to.equal('other');
    });
  });

  describe('selectors', () => {
    const resolve = async (selector?: string) => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target><span>Label</span></test-anatomy-target>
          <doc-component-anatomy-item .selector=${selector}></doc-component-anatomy-item>
        </doc-component-anatomy>
      `);
      await settle(el);

      return el.querySelector<ComponentAnatomyItem>('doc-component-anatomy-item')!;
    };

    it('should resolve an empty selector to the component', async () => {
      expect((await resolve()).resolved).to.be.true;
    });

    it('should resolve :host to the component', async () => {
      expect((await resolve(':host')).resolved).to.be.true;
    });

    it('should resolve ::part() in the shadow root', async () => {
      expect((await resolve('::part(button)')).resolved).to.be.true;
    });

    it('should resolve a selector in the light DOM', async () => {
      expect((await resolve('span')).resolved).to.be.true;
    });

    it('should fall back to the shadow root', async () => {
      expect((await resolve('.shadow-only')).resolved).to.be.true;
    });

    it('should fall back to the shadow roots of nested components', async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target><test-anatomy-nested></test-anatomy-nested></test-anatomy-target>
          <doc-component-anatomy-item selector=".deep"></doc-component-anatomy-item>
        </doc-component-anatomy>
      `);
      await settle(el);

      expect(el.querySelector<ComponentAnatomyItem>('doc-component-anatomy-item')!.resolved).to.be
        .true;
      expect(markersOf(el)).to.deep.equal(['1']);
    });

    it('should prefer a match in the light DOM over one in a nested shadow root', async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target>
            <test-anatomy-nested></test-anatomy-nested>
            <span
              class="deep"
              style="display: inline-block; inline-size: 40px; block-size: 8px"></span>
          </test-anatomy-target>
          <doc-component-anatomy-item selector=".deep"></doc-component-anatomy-item>
        </doc-component-anatomy>
      `);
      await settle(el);

      const light = el
          .querySelector<HTMLElement>('test-anatomy-target > .deep')!
          .getBoundingClientRect(),
        stage = el.renderRoot.querySelector('.stage')!.getBoundingClientRect();

      expect(el.markers[0].anchorX).to.be.closeTo(light.left - stage.left + light.width / 2, 1);
    });

    it('should not resolve an unknown part', async () => {
      expect((await resolve('::part(nope)')).resolved).to.be.false;
    });

    it('should not throw on an invalid selector', async () => {
      expect((await resolve('[[invalid')).resolved).to.be.false;
    });
  });

  describe('unresolved', () => {
    let item: ComponentAnatomyItem;

    beforeEach(async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target><span>Label</span></test-anatomy-target>
          <doc-component-anatomy-item
            selector=".missing"
            heading="Missing"></doc-component-anatomy-item>
        </doc-component-anatomy>
      `);
      item = el.querySelector<ComponentAnatomyItem>('doc-component-anatomy-item')!;

      await settle(el);
    });

    it('should keep the number of the item', () => {
      expect(item.number).to.equal(1);
    });

    it('should not render a marker', () => {
      expect(markersOf(el)).to.have.length(0);
    });

    it('should have the unresolved custom state', () => {
      expect(item.matches(':state(unresolved)')).to.be.true;
    });

    it('should warn once', async () => {
      el.refresh();
      await settle(el);

      expect(console.warn).toHaveBeenCalledOnce();
    });

    it('should clear the state once the selector matches', async () => {
      item.selector = 'span';
      await item.updateComplete;
      await settle(el);

      expect(item.matches(':state(unresolved)')).to.be.false;
      expect(markersOf(el)).to.deep.equal(['1']);
    });
  });

  describe('parts rendered later', () => {
    it('should resolve a part that is added to the shadow root after the first render', async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target><span>Label</span></test-anatomy-target>
          <doc-component-anatomy-item selector=".late" heading="Late"></doc-component-anatomy-item>
        </doc-component-anatomy>
      `);
      await settle(el);

      const item = el.querySelector<ComponentAnatomyItem>('doc-component-anatomy-item')!;
      expect(item.resolved).to.be.false;

      const late = document.createElement('span');
      late.className = 'late';
      late.style.cssText = 'display: inline-block; inline-size: 8px; block-size: 8px';
      el.querySelector('test-anatomy-target')!
        .shadowRoot!.querySelector('[part="button"]')!
        .append(late);
      await settle(el);

      expect(item.resolved).to.be.true;
      expect(markersOf(el)).to.deep.equal(['1']);
    });
  });

  describe('overlapping markers', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target>
            <span class="a" style="display: inline-block; inline-size: 4px; block-size: 4px"></span>
            <span class="b" style="display: inline-block; inline-size: 4px; block-size: 4px"></span>
          </test-anatomy-target>
          <doc-component-anatomy-item selector=".a"></doc-component-anatomy-item>
          <doc-component-anatomy-item selector=".b"></doc-component-anatomy-item>
        </doc-component-anatomy>
      `);

      await settle(el);
    });

    it('should push the markers apart', () => {
      const [a, b] = el.markers;

      expect(Math.abs(b.x - a.x)).to.be.at.least(32);
    });

    it('should bend the line of a marker that moved', () => {
      const paths = Array.from(el.renderRoot.querySelectorAll('.lines path')).map(p =>
        p.getAttribute('d')
      );

      expect(paths.some(d => d?.includes('H'))).to.be.true;
    });
  });

  describe('highlight', () => {
    const isHighlighted = (item: ComponentAnatomyItem) =>
        getComputedStyle(item)
          .getPropertyValue('--doc-component-anatomy-item-highlighted')
          .trim() === 'true',
      highlightedLines = () =>
        Array.from(el.renderRoot.querySelectorAll<SVGPathElement>('.lines path'))
          .filter(path => getComputedStyle(path).strokeWidth === '2px')
          .map(path => path.dataset.number),
      highlightedMarkers = () =>
        Array.from(el.renderRoot.querySelectorAll<HTMLElement>('.marker.highlighted')).map(m =>
          m.textContent?.trim()
        );

    beforeEach(async () => {
      el = await fixture(html`
        <doc-component-anatomy>
          <test-anatomy-target><span>Label</span></test-anatomy-target>
          <doc-component-anatomy-item selector="span" heading="Text label"
            >The label.</doc-component-anatomy-item
          >
          <doc-component-anatomy-item selector="::part(button)" heading="Container">
            The container.
          </doc-component-anatomy-item>
          <doc-component-anatomy-item selector=".missing" heading="Missing"
            >Missing.</doc-component-anatomy-item
          >
        </doc-component-anatomy>
      `);
      items = Array.from(el.querySelectorAll<ComponentAnatomyItem>('doc-component-anatomy-item'));

      await settle(el);
    });

    it('should not highlight anything by default', () => {
      expect(highlightedMarkers()).to.have.length(0);
      expect(highlightedLines()).to.have.length(0);
      expect(items.some(isHighlighted)).to.be.false;
    });

    it('should highlight the marker and line when hovering an item', async () => {
      await userEvent.hover(items[1]);
      await el.updateComplete;

      expect(highlightedMarkers()).to.deep.equal(['2']);
      expect(highlightedLines()).to.deep.equal(['2']);
      expect(isHighlighted(items[1])).to.be.true;
    });

    it('should highlight the item and line when hovering a marker, using CSS only', async () => {
      await userEvent.hover(el.renderRoot.querySelector<HTMLElement>('.marker[data-number="1"]')!);

      expect(el.highlighted).to.be.undefined;
      expect(isHighlighted(items[0])).to.be.true;
      expect(isHighlighted(items[1])).to.be.false;
      expect(highlightedLines()).to.deep.equal(['1']);
    });

    it('should style the number of a highlighted item like the marker', async () => {
      await userEvent.hover(el.renderRoot.querySelector<HTMLElement>('.marker[data-number="1"]')!);

      const badge = items[0].renderRoot.querySelector('.badge')!,
        marker = el.renderRoot.querySelector('.marker[data-number="1"]')!;

      expect(getComputedStyle(badge).backgroundColor).to.equal(
        getComputedStyle(marker).backgroundColor
      );
    });

    it('should move the highlight to another item', async () => {
      await userEvent.hover(items[0]);
      await userEvent.hover(items[1]);
      await el.updateComplete;

      expect(isHighlighted(items[0])).to.be.false;
      expect(isHighlighted(items[1])).to.be.true;
      expect(highlightedMarkers()).to.deep.equal(['2']);
    });

    it('should remove the highlight when the pointer leaves', async () => {
      await userEvent.hover(items[0]);
      await userEvent.unhover(el);
      await el.updateComplete;

      expect(isHighlighted(items[0])).to.be.false;
      expect(highlightedMarkers()).to.have.length(0);
    });

    it('should not highlight an unresolved item', async () => {
      await userEvent.hover(items[2]);
      await el.updateComplete;

      expect(isHighlighted(items[2])).to.be.false;
      expect(highlightedMarkers()).to.have.length(0);
    });
  });
});
