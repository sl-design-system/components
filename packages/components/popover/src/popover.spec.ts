import { type Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Popover } from './popover.js';
import './register.js';

describe('sl-popover', () => {
  let el: HTMLElement;
  let button: Button;
  let popover: Popover;

  const onClick = (event: Event & { target: HTMLElement }): void => {
    (event.target.nextElementSibling as HTMLElement).togglePopover();
  };

  const showPopoverElement = async () => {
    const clickEvent = new Event('click');
    button?.dispatchEvent(clickEvent);
    await popover.updateComplete;
    return await new Promise(resolve => setTimeout(resolve));
  };

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button id="anchor" variant="primary" @click=${onClick}>Toggle popover</sl-button>
          <sl-popover>
            <header>Please confirm</header>
            <section>Are you sure you want to continue?</section>
            <footer>
              <sl-button size="sm">Cancel</sl-button>
              <sl-button size="sm" variant="primary">Confirm</sl-button>
            </footer>
          </sl-popover>
        </div>
      `);
      button = el.querySelector('sl-button') as Button;
      popover = el.querySelector('sl-popover') as Popover;
    });

    it('should set popover attribute if not already set', () => {
      expect(popover).to.have.attribute('popover');
    });

    it('should set id if not already set', () => {
      expect(popover).to.have.attribute('id');
      expect(popover.id).to.match(/sl-popover-(\d+)/);
    });

    it('should not inherit the font weight of its surroundings', () => {
      el.style.fontWeight = 'bold';

      expect(getComputedStyle(popover).fontWeight).to.equal('400');
    });

    it('should not show the popover by default', () => {
      expect(popover.matches(':popover-open')).to.be.false;
    });

    it('should show the popover after togglePopover was called', async () => {
      await showPopoverElement();

      expect(popover?.matches(':popover-open')).to.be.true;
    });
  });

  it('should let Escape reach the trigger parent after closing the popover', async () => {
    el = await fixture(html`
      <div>
        <button>Toggle popover</button>
        <sl-popover>Popover content</sl-popover>
      </div>
    `);

    const trigger = el.querySelector('button')!,
      onKeydown = vi.fn<(event: KeyboardEvent) => void>();

    popover = el.querySelector('sl-popover')!;
    el.addEventListener('keydown', onKeydown);

    trigger.focus();
    popover.showPopover({ source: trigger });
    await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{Escape}');

    expect(popover.matches(':popover-open')).to.be.false;
    expect(onKeydown).not.toHaveBeenCalled();

    await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('false');
    await userEvent.keyboard('{Escape}');

    expect(onKeydown).toHaveBeenCalledOnce();
  });

  describe('Closing popover', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button id="anchor2" variant="primary" @click=${onClick}>Toggle popover</sl-button>
          <sl-popover> Popover content </sl-popover>
        </div>
      `);

      button = el.querySelector('sl-button') as Button;
      popover = el.querySelector('sl-popover') as Popover;

      await showPopoverElement();
    });

    it('should close the popover after togglePopover was called twice', async () => {
      await showPopoverElement();

      expect(popover?.matches(':popover-open')).to.be.false;
    });

    it('should close the popover on escape', async () => {
      await userEvent.keyboard('{Escape}');

      expect(popover?.matches(':popover-open')).to.be.false;
    });
  });

  describe('Hiding popover', () => {
    const hideOnClick = (event: Event & { target: HTMLElement }): void => {
      (event.target.nextElementSibling as HTMLElement).hidePopover();
    };

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button popovertarget="popover-2" id="anchor2" variant="primary" @click=${hideOnClick}
            >Toggle popover</sl-button
          >
          <sl-popover id="popover-2"> Popover content </sl-popover>
        </div>
      `);

      button = el.querySelector('sl-button') as Button;
      popover = el.querySelector('sl-popover') as Popover;

      await showPopoverElement();
    });

    it('should close the popover after hidePopover was called', async () => {
      const clickEvent = new Event('click');
      button?.dispatchEvent(clickEvent);
      await popover.updateComplete;

      expect(popover?.matches(':popover-open')).to.be.false;
    });
  });

  describe('anchoring', () => {
    // The `toggle` event is queued as a task, so it fires after `updateComplete` has resolved.
    const afterToggle = () => new Promise(resolve => setTimeout(resolve));

    /** The `anchor-name` the popover gives its anchor; unique to the popover. */
    let anchorName: string;

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button id="anchor4" variant="primary">Toggle popover</sl-button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      button = el.querySelector('sl-button') as Button;
      popover = el.querySelector('sl-popover') as Popover;

      // The anchor name is unique to the popover, but not derived from its id; the id it falls
      // back to is built from the same counter, so it can be read back from there.
      anchorName = `--sl-popover-anchor-${popover.id.replace('sl-popover-', '')}`;
    });

    it('should not anchor the popover when it is opened without an invoker', async () => {
      popover.showPopover();
      await afterToggle();

      expect(popover.style.positionAnchor).to.equal('');
      expect(popover.placement).to.be.undefined;
    });

    it('should anchor the popover to the element that invoked it', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      expect(button.style.anchorName).to.equal(anchorName);
      expect(popover.style.positionAnchor).to.equal(anchorName);
    });

    it('should keep an anchor name that was already set', async () => {
      button.style.anchorName = '--custom';

      popover.showPopover({ source: button });
      await afterToggle();

      expect(button.style.anchorName).to.equal(`--custom, ${anchorName}`);
      expect(popover.style.positionAnchor).to.equal(anchorName);
    });

    it('should not add its anchor name to the same anchor twice', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      popover.showPopover({ source: button });
      await afterToggle();

      expect(button.style.anchorName).to.equal(anchorName);
    });

    it('should stop anchoring the popover when it closes', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      expect(popover.style.positionAnchor).to.equal('');
      expect(popover.placement).to.be.undefined;
    });

    it('should set the placement the popover ended up on', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      // The fixture sits at the top of the page, so there is room below the anchor.
      const anchorRect = button.getBoundingClientRect(),
        popoverRect = popover.getBoundingClientRect();

      expect(popoverRect.top).to.be.at.least(anchorRect.bottom);
      expect(popover.placement).to.equal('bottom');
      expect(popover.matches(':state(anchored-bottom)')).to.be.true;
    });

    it('should only set the custom state of the side it ended up on', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      expect(popover.matches(':state(anchored-bottom)')).to.be.true;
      expect(popover.matches(':state(anchored-top)')).to.be.false;
      expect(popover.matches(':state(anchored-left)')).to.be.false;
      expect(popover.matches(':state(anchored-right)')).to.be.false;
    });

    describe('the arrow', () => {
      it('should stay anchored when the content of the popover is replaced', async () => {
        const arrow = popover.renderRoot.querySelector('[part="arrow"]')!;

        popover.textContent = 'Other content';
        await afterToggle();

        popover.showPopover({ source: button });
        await afterToggle();

        expect(getComputedStyle(arrow).positionAnchor).to.equal(popover.style.positionAnchor);

        popover.replaceChildren('More content');
        await vi.waitFor(() =>
          expect(getComputedStyle(arrow).positionAnchor).to.equal(popover.style.positionAnchor)
        );
      });

      /** The gap between the anchor and the given rect, on the side the popover ended up on. */
      const gap = (anchor: DOMRect, rect: DOMRect, placement: string): number => {
        switch (placement) {
          case 'top':
            return anchor.top - rect.bottom;
          case 'bottom':
            return rect.top - anchor.bottom;
          case 'left':
            return anchor.left - rect.right;
          default:
            return rect.left - anchor.right;
        }
      };

      /** How far the arrow reaches past the edge of the popover facing the anchor. */
      const overlap = (popoverRect: DOMRect, rect: DOMRect, placement: string): number => {
        switch (placement) {
          case 'top':
            return popoverRect.bottom - rect.top;
          case 'bottom':
            return rect.bottom - popoverRect.top;
          case 'left':
            return popoverRect.right - rect.left;
          default:
            return rect.right - popoverRect.left;
        }
      };

      /** The center of the rect on the axis the arrow slides along. */
      const center = (rect: DOMRect, placement: string): number =>
        placement === 'top' || placement === 'bottom'
          ? (rect.left + rect.right) / 2
          : (rect.top + rect.bottom) / 2;

      (['top', 'right', 'bottom', 'left'] as const).forEach(placement => {
        describe(`anchored at the ${placement}`, () => {
          let anchor: HTMLElement, anchorRect: DOMRect, arrowRect: DOMRect, popoverRect: DOMRect;
          let borderWidth: number, offset: number;

          beforeEach(async () => {
            // The anchor sits in the middle of the viewport, so the popover has room on every side.
            el = await fixture(html`
              <div>
                <button id="anchor7" style="position: fixed; inset: 300px auto auto 400px">
                  Anchor
                </button>
                <sl-popover>Popover content</sl-popover>
              </div>
            `);

            anchor = el.querySelector('button') as HTMLElement;
            popover = el.querySelector('sl-popover') as Popover;
            popover.style.setProperty('position-area', `${placement} span-all`);

            popover.showPopover({ source: anchor });
            await afterToggle();

            const style = getComputedStyle(popover);

            borderWidth = parseFloat(style.getPropertyValue('--sl-size-borderWidth-default'));
            offset = parseFloat(style.getPropertyValue('--_offset'));
            anchorRect = anchor.getBoundingClientRect();
            popoverRect = popover.getBoundingClientRect();
            arrowRect = popover.renderRoot.querySelector('[part="arrow"]')!.getBoundingClientRect();
          });

          it('should end up on that side', () => {
            expect(popover.placement).to.equal(placement);
          });

          it('should leave the offset between the anchor and the popover', () => {
            expect(gap(anchorRect, popoverRect, placement)).to.equal(offset);
          });

          it('should overlap the border of the container so the two shapes join up', () => {
            expect(overlap(popoverRect, arrowRect, placement)).to.equal(borderWidth);
          });

          it('should be centered on the anchor', () => {
            expect(center(arrowRect, placement)).to.be.closeTo(center(anchorRect, placement), 0.5);
          });
        });
      });

      (['left', 'right'] as const).forEach(placement => {
        it(`should join up with the popover at the ${placement} in RTL`, async () => {
          el = await fixture(html`
            <div dir="rtl">
              <button style="position: fixed; inset: 300px auto auto 400px">Anchor</button>
              <sl-popover>Popover content</sl-popover>
            </div>
          `);

          const anchor = el.querySelector('button')!;
          popover = el.querySelector('sl-popover')!;
          popover.style.setProperty('position-area', `${placement} span-all`);

          popover.showPopover({ source: anchor });
          await afterToggle();

          const style = getComputedStyle(popover),
            arrow = popover.renderRoot.querySelector('[part="arrow"]')!,
            popoverRect = popover.getBoundingClientRect();

          expect(popover.placement).to.equal(placement);
          expect(gap(anchor.getBoundingClientRect(), popoverRect, placement)).to.equal(
            parseFloat(style.getPropertyValue('--_offset'))
          );
          expect(overlap(popoverRect, arrow.getBoundingClientRect(), placement)).to.equal(
            parseFloat(style.getPropertyValue('--sl-size-borderWidth-default'))
          );
        });
      });
    });
  });

  describe('content that does not fit', () => {
    let anchor: HTMLElement, container: HTMLElement;

    /** Opens a popover on an anchor at the given percentage of the height of the viewport. */
    const open = async (top: number, contentHeight: string, style = ''): Promise<void> => {
      el = await fixture(html`
        <div>
          <button style="block-size: 20px; inset: ${top}dvh auto auto 200px; position: fixed">
            Anchor
          </button>
          <sl-popover style=${style}>
            <div style="block-size: ${contentHeight}">Popover content</div>
          </sl-popover>
        </div>
      `);

      anchor = el.querySelector('button')!;
      popover = el.querySelector('sl-popover')!;
      container = popover.renderRoot.querySelector<HTMLElement>('[part="container"]')!;

      popover.showPopover({ source: anchor });
      await new Promise(resolve => setTimeout(resolve));
    };

    it('should scroll below the anchor when that is the larger space', async () => {
      await open(40, '200dvh');

      const rect = popover.getBoundingClientRect();

      expect(popover.placement).to.equal('bottom');
      expect(rect.top).to.be.greaterThan(anchor.getBoundingClientRect().bottom);
      expect(rect.bottom).to.be.at.most(window.innerHeight);
      expect(container.getBoundingClientRect().height).to.be.closeTo(rect.height, 0.5);
      expect(container.scrollHeight).to.be.greaterThan(container.clientHeight);
    });

    it('should scroll above the anchor when that is the larger space', async () => {
      await open(60, '200dvh');

      const rect = popover.getBoundingClientRect();

      expect(popover.placement).to.equal('top');
      expect(rect.top).to.be.at.least(0);
      expect(rect.bottom).to.be.lessThan(anchor.getBoundingClientRect().top);
      expect(container.getBoundingClientRect().height).to.be.closeTo(rect.height, 0.5);
      expect(container.scrollHeight).to.be.greaterThan(container.clientHeight);
    });

    it('should not scroll when the content fits on the opposite side', async () => {
      await open(80, '50dvh');

      expect(popover.placement).to.equal('top');
      expect(container.scrollHeight).to.equal(container.clientHeight);
    });

    it('should not scroll when the content fits below, even if there is more space above', async () => {
      await open(60, '10dvh');

      expect(popover.placement).to.equal('bottom');
      expect(container.scrollHeight).to.equal(container.clientHeight);
    });

    it('should update the placement when the content grows while the popover is open', async () => {
      await open(70, '10dvh');

      expect(popover.placement).to.equal('bottom');

      popover.querySelector('div')!.style.blockSize = '50dvh';

      await vi.waitFor(() => expect(popover.placement).to.equal('top'));

      expect(popover.matches(':state(anchored-top)')).to.be.true;
      expect(popover.getBoundingClientRect().bottom).to.be.lessThan(
        anchor.getBoundingClientRect().top
      );
    });

    it('should update the placement when the anchor moves while the popover is open', async () => {
      await open(10, '20dvh');

      expect(popover.placement).to.equal('bottom');

      anchor.style.insetBlockStart = '90dvh';
      await vi.waitFor(() => expect(popover.placement).to.equal('top'));

      // It has to keep up with every move, not just the first.
      anchor.style.insetBlockStart = '10dvh';
      await vi.waitFor(() => expect(popover.placement).to.equal('bottom'));

      anchor.style.insetBlockStart = '90dvh';
      await vi.waitFor(() => expect(popover.placement).to.equal('top'));
    });

    it('should update the placement when the anchor scrolls inside a shadow root', async () => {
      const host = await fixture<HTMLElement>(html`<div></div>`),
        root = host.attachShadow({ mode: 'open' });

      root.innerHTML = `
        <div style="block-size: 100dvh; inset: 0; overflow: auto; position: fixed">
          <button style="display: block; margin-block: 90dvh 200dvh">Anchor</button>
          <sl-popover><div style="block-size: 20dvh">Popover content</div></sl-popover>
        </div>
      `;
      popover = root.querySelector('sl-popover')!;
      await popover.updateComplete;

      popover.showPopover({ source: root.querySelector('button')! });
      await vi.waitFor(() => expect(popover.placement).to.equal('top'));

      root.querySelector('div')!.scrollTop = window.innerHeight * 0.8;
      await vi.waitFor(() => expect(popover.placement).to.equal('bottom'));
    });

    it('should be able to focus and scroll the content with the keyboard', async () => {
      await open(40, '200dvh');

      expect(container.tabIndex).to.equal(0);
      expect(container).to.have.attribute('role', 'group');
      expect(container.ariaLabelledByElements).to.deep.equal([anchor]);

      anchor.focus();
      await userEvent.keyboard('{Tab}');

      expect(popover.shadowRoot!.activeElement).to.equal(container);

      await userEvent.keyboard('{PageDown}');
      await vi.waitFor(() => expect(container.scrollTop).to.be.greaterThan(0));
    });

    it('should not make the content focusable when it does not scroll', async () => {
      await open(40, '10dvh');

      expect(container).not.to.have.attribute('tabindex');
      expect(container).not.to.have.attribute('role');
    });

    it('should stop making the content focusable when it no longer scrolls', async () => {
      await open(40, '200dvh');

      popover.querySelector('div')!.style.blockSize = '10dvh';

      await vi.waitFor(() => expect(container).not.to.have.attribute('tabindex'));
    });

    it('should not make the content focusable when there is something else to focus', async () => {
      await open(40, '200dvh');

      const action = document.createElement('sl-button');
      action.textContent = 'Action';
      popover.append(action);

      await vi.waitFor(() => expect(container).not.to.have.attribute('tabindex'));
    });

    it('should make the content focusable when the only thing to focus is disabled', async () => {
      await open(40, '200dvh');

      const action = document.createElement('sl-button');
      action.textContent = 'Action';
      popover.querySelector('div')!.append(action);

      await vi.waitFor(() => expect(container).not.to.have.attribute('tabindex'));

      action.disabled = true;
      await vi.waitFor(() => expect(container).to.have.attribute('tabindex', '0'));

      action.disabled = false;
      await vi.waitFor(() => expect(container).not.to.have.attribute('tabindex'));
    });

    it('should make the content focusable when the only thing to focus is inert', async () => {
      await open(40, '200dvh');

      const content = popover.querySelector('div')!,
        action = document.createElement('sl-button');
      action.textContent = 'Action';
      content.append(action);

      await vi.waitFor(() => expect(container).not.to.have.attribute('tabindex'));

      content.inert = true;
      await vi.waitFor(() => expect(container).to.have.attribute('tabindex', '0'));
    });

    it('should keep the content focusable when the only thing to focus uses the scroll keys itself', async () => {
      await open(40, '200dvh');

      popover.querySelector('div')!.append(document.createElement('textarea'));
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(container).to.have.attribute('tabindex', '0');
    });

    it('should make the content focusable when it only scrolls horizontally', async () => {
      await open(40, '20px', 'max-inline-size: 200px');

      expect(container).not.to.have.attribute('tabindex');

      popover.querySelector('div')!.style.inlineSize = '600px';

      await vi.waitFor(() => expect(container).to.have.attribute('tabindex', '0'));
      expect(container.scrollHeight).to.equal(container.clientHeight);
    });

    it('should keep the keys that scroll the content inside the popover', async () => {
      await open(40, '200dvh');

      const onKeydown = vi.fn<(event: Event) => void>();
      el.addEventListener('keydown', onKeydown);

      container.focus();
      await userEvent.keyboard('{ArrowDown}{ArrowUp}{ArrowLeft}{ArrowRight}{Home}{End}');

      expect(onKeydown).not.toHaveBeenCalled();
      await vi.waitFor(() => expect(container.scrollTop).to.be.greaterThan(0));

      await userEvent.keyboard('a');

      expect(onKeydown).toHaveBeenCalledOnce();
    });

    it('should scroll when the content exceeds the maximum set by the consumer', async () => {
      await open(10, '50dvh', 'max-block-size: 100px');

      expect(popover.placement).to.equal('bottom');
      expect(container.getBoundingClientRect().height).to.equal(100);
      expect(container.scrollHeight).to.be.greaterThan(container.clientHeight);
    });
  });

  describe('reconnecting', () => {
    // The `toggle` event is queued as a task, so it fires after `updateComplete` has resolved.
    const afterToggle = () => new Promise(resolve => setTimeout(resolve));

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button id="anchor5" variant="primary">Toggle popover</sl-button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      button = el.querySelector('sl-button') as Button;
      popover = el.querySelector('sl-popover') as Popover;
    });

    it('should still anchor the popover after it was moved in the DOM', async () => {
      // The stylesheet that anchors the arrow is a child of the popover, so it travels with it.
      popover.remove();
      el.append(popover);

      popover.showPopover({ source: button });
      await afterToggle();

      expect(popover.querySelectorAll('style')).to.have.length(1);
      expect(popover.placement).to.equal('bottom');
      expect(popover.matches(':state(anchored-bottom)')).to.be.true;
    });
  });

  describe('CSS anchoring', () => {
    // The `toggle` event is queued as a task, so it fires after `updateComplete` has resolved.
    const afterToggle = () => new Promise(resolve => setTimeout(resolve));

    let anchor: HTMLElement, sheet: CSSStyleSheet;

    beforeEach(async () => {
      // The name comes from a stylesheet, not from an inline style, so closing the popover has to
      // leave the declaration where it was.
      sheet = new CSSStyleSheet();
      sheet.replaceSync('#css-anchor { anchor-name: --css-anchor; }');
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

      el = await fixture(html`
        <div>
          <button id="css-anchor" style="position: fixed; inset: 300px auto auto 400px">
            Anchor
          </button>
          <sl-popover style="position-anchor: --css-anchor">Popover content</sl-popover>
        </div>
      `);

      anchor = el.querySelector('button') as HTMLElement;
      popover = el.querySelector('sl-popover') as Popover;
    });

    afterEach(() => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== sheet);
    });

    it('should not place the popover when it is opened without an invoker', async () => {
      popover.showPopover();
      await afterToggle();

      // CSS still positions the popover, but the component has no anchor to measure against, so
      // there is no placement and the arrow stays hidden rather than rendering in flow.
      expect(popover.placement).to.be.undefined;

      const arrow = popover.renderRoot.querySelector('[part="arrow"]')!;

      expect(getComputedStyle(arrow).display).to.equal('none');
    });

    it('should keep the position anchor the consumer set', async () => {
      popover.showPopover();
      await afterToggle();

      expect(popover.style.positionAnchor).to.equal('--css-anchor');

      popover.hidePopover();
      await afterToggle();

      expect(popover.style.positionAnchor).to.equal('--css-anchor');
    });

    it('should restore the position anchor the consumer set after opening from an invoker', async () => {
      popover.showPopover({ source: anchor });
      await afterToggle();

      expect(popover.style.positionAnchor).to.not.equal('--css-anchor');

      popover.hidePopover();
      await afterToggle();

      expect(popover.style.positionAnchor).to.equal('--css-anchor');
    });

    it('should keep the name of another popover on the same anchor', async () => {
      const other = document.createElement('sl-popover');
      other.setAttribute('popover', 'manual');
      other.textContent = 'Other popover';
      el.append(other);

      popover.setAttribute('popover', 'manual');

      popover.showPopover({ source: anchor });
      await afterToggle();
      other.showPopover({ source: anchor });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      // Closing one popover must not take the other one's name off the shared anchor.
      expect(other.style.positionAnchor).to.not.equal('');
      expect(getComputedStyle(anchor).anchorName).to.contain(other.style.positionAnchor);
    });

    it('should keep a name from a stylesheet while another popover is open on the same anchor', async () => {
      const other = document.createElement('sl-popover');
      other.setAttribute('popover', 'manual');
      other.textContent = 'Other popover';
      el.append(other);

      popover.setAttribute('popover', 'manual');

      popover.showPopover({ source: anchor });
      await afterToggle();
      other.showPopover({ source: anchor });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      expect(getComputedStyle(anchor).anchorName).to.equal(
        `--css-anchor, ${other.style.positionAnchor}`
      );

      other.hidePopover();
      await afterToggle();

      expect(anchor.style.anchorName).to.equal('');
      expect(getComputedStyle(anchor).anchorName).to.equal('--css-anchor');
    });

    it('should not leave a name that came from a stylesheet behind inline', async () => {
      popover.showPopover({ source: anchor });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      // The name is still there, but it comes from the stylesheet again, so a later class or
      // theme change can update it.
      expect(anchor.style.anchorName).to.equal('');
      expect(getComputedStyle(anchor).anchorName).to.equal('--css-anchor');
    });

    it('should use the new name when the stylesheet changes while the popover is open', async () => {
      const other = document.createElement('sl-popover');
      other.setAttribute('popover', 'manual');
      other.textContent = 'Other popover';
      el.append(other);

      popover.setAttribute('popover', 'manual');

      popover.showPopover({ source: anchor });
      await afterToggle();
      other.showPopover({ source: anchor });
      await afterToggle();

      const style = document.createElement('style');
      style.textContent = 'button:not(#a#b) { anchor-name: --new-anchor; }';
      el.append(style);

      popover.hidePopover();
      await afterToggle();

      expect(getComputedStyle(anchor).anchorName).to.equal(
        `--new-anchor, ${other.style.positionAnchor}`
      );

      other.hidePopover();
      await afterToggle();

      expect(anchor.style.anchorName).to.equal('');
      expect(getComputedStyle(anchor).anchorName).to.equal('--new-anchor');
    });

    it('should keep a name the consumer set inline', async () => {
      anchor.style.anchorName = '--inline-anchor';

      popover.showPopover({ source: anchor });
      await afterToggle();

      expect(getComputedStyle(anchor).anchorName).to.equal(
        `--inline-anchor, ${popover.style.positionAnchor}`
      );

      popover.hidePopover();
      await afterToggle();

      expect(anchor.style.anchorName).to.equal('--inline-anchor');
    });
  });

  describe('aria', () => {
    // The `toggle` event is queued as a task, so it fires after `updateComplete` has resolved.
    const afterToggle = () => new Promise(resolve => setTimeout(resolve));

    let anchor: HTMLElement;

    const setup = async (template: ReturnType<typeof html>) => {
      el = await fixture(template);

      anchor = el.querySelector('button') as HTMLElement;
      popover = el.querySelector('sl-popover') as Popover;

      popover.showPopover({ source: anchor });
      await afterToggle();
    };

    it('should describe the invoker with the popover', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      expect(anchor).to.have.attribute('aria-describedby', popover.id);
    });

    it('should reflect whether it is open in aria-expanded on the invoker', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      expect(anchor).to.have.attribute('aria-expanded', 'true');

      popover.hidePopover();
      await afterToggle();

      expect(anchor).to.have.attribute('aria-expanded', 'false');
    });

    it('should keep the invoker expanded until the last of its popovers closes', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover popover="manual">Popover content</sl-popover>
          <sl-popover popover="manual">Other popover</sl-popover>
        </div>
      `);

      const other = el.querySelector<Popover>('sl-popover:last-of-type')!;

      other.showPopover({ source: anchor });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      expect(anchor).to.have.attribute('aria-expanded', 'true');

      other.hidePopover();
      await afterToggle();

      expect(anchor).to.have.attribute('aria-expanded', 'false');
    });

    it('should leave the details relationship to the browser', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      // An invoker command gives the button an implicit `aria-details` pointing at the popover,
      // which lives on the accessible node rather than on an attribute.
      expect(anchor).not.to.have.attribute('aria-details');
    });

    it('should not describe the invoker when no-describedby is set', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover no-describedby>Popover content</sl-popover>
        </div>
      `);

      expect(anchor).not.to.have.attribute('aria-describedby');
    });

    it('should not describe the invoker when the popover has rich content', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover>
            <header>Please confirm</header>
            <section>Are you sure?</section>
          </sl-popover>
        </div>
      `);

      expect(anchor).not.to.have.attribute('aria-describedby');
    });

    it('should leave attributes the consumer set alone', async () => {
      await setup(html`
        <div>
          <button aria-describedby="other" aria-details="other">Toggle</button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      expect(anchor).to.have.attribute('aria-details', 'other');
      expect(anchor).to.have.attribute('aria-describedby', 'other');

      popover.hidePopover();
      await afterToggle();

      expect(anchor).to.have.attribute('aria-details', 'other');
      expect(anchor).to.have.attribute('aria-describedby', 'other');
    });

    it('should remove the attributes it set when the popover closes', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      popover.hidePopover();
      await afterToggle();

      expect(anchor).not.to.have.attribute('aria-details');
      expect(anchor).not.to.have.attribute('aria-describedby');
    });

    it('should keep a description that was added while the popover was open', async () => {
      await setup(html`
        <div>
          <button>Toggle</button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      anchor.setAttribute('aria-describedby', `${popover.id} other`);
      popover.hidePopover();
      await afterToggle();

      expect(anchor).to.have.attribute('aria-describedby', 'other');
    });
  });

  describe('aria on an element that forwards it', () => {
    // The `toggle` event is queued as a task, so it fires after `updateComplete` has resolved.
    const afterToggle = () => new Promise(resolve => setTimeout(resolve));

    let first: HTMLElement, second: HTMLElement;

    const describedBy = () =>
      button.renderRoot.querySelector('button')!.ariaDescribedByElements ?? [];

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button aria-describedby="first">Toggle</sl-button>
          <span id="first">First</span>
          <span id="second">Second</span>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      button = el.querySelector('sl-button')!;
      first = el.querySelector('#first')!;
      second = el.querySelector('#second')!;
      popover = el.querySelector('sl-popover')!;
    });

    it('should keep the description the consumer set', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      expect(describedBy()).to.deep.equal([first, popover]);

      popover.hidePopover();
      await afterToggle();

      expect(describedBy()).to.deep.equal([first]);
    });

    it('should keep a description that was set while the popover was open', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      button.setAttribute('aria-describedby', 'second');
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      expect(describedBy()).to.deep.equal([second]);
    });
  });

  describe('invoker source', () => {
    // The `toggle` event is queued as a task, so it fires after `updateComplete` has resolved.
    const afterToggle = () => new Promise(resolve => setTimeout(resolve));

    let otherButton: Button;

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button id="anchor3" variant="primary">Anchor</sl-button>
          <sl-button id="other">Other</sl-button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      button = el.querySelector('#anchor3') as Button;
      otherButton = el.querySelector('#other') as Button;
      popover = el.querySelector('sl-popover') as Popover;
    });

    it('should position the popover against the invoker source', async () => {
      popover.showPopover({ source: otherButton });
      await afterToggle();

      const anchorRect = otherButton.getBoundingClientRect(),
        popoverRect = popover.getBoundingClientRect();

      expect(otherButton.style.anchorName).to.equal(
        `--sl-popover-anchor-${popover.id.replace('sl-popover-', '')}`
      );
      expect(popoverRect.top).to.be.at.least(anchorRect.bottom);
    });

    it('should re-anchor the popover when it is reopened from another source', async () => {
      popover.showPopover({ source: button });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      popover.showPopover({ source: otherButton });
      await afterToggle();

      expect(button.style.anchorName).to.equal('');
      expect(otherButton.style.anchorName).to.equal(
        `--sl-popover-anchor-${popover.id.replace('sl-popover-', '')}`
      );
    });

    it('should re-anchor the popover to a source that comes before the previous one', async () => {
      popover.showPopover({ source: otherButton });
      await afterToggle();

      popover.hidePopover();
      await afterToggle();

      popover.showPopover({ source: button });
      await afterToggle();

      // A duplicate `anchor-name` resolves to the last one in tree order, so leaving the name on
      // `otherButton` would keep the popover anchored there instead of moving it to `button`.
      const anchorRect = button.getBoundingClientRect(),
        popoverRect = popover.getBoundingClientRect();

      expect(otherButton.style.anchorName).to.equal('');
      expect(popoverRect.top).to.be.at.least(anchorRect.bottom);
    });
  });

  describe('togglePopover in browsers that only support a boolean', () => {
    let source: HTMLElement;

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <button>Toggle</button>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      source = el.querySelector('button')!;
      popover = el.querySelector('sl-popover')!;

      const toggle = HTMLElement.prototype.togglePopover,
        legacyToggle = vi
          .spyOn(HTMLElement.prototype, 'togglePopover')
          .mockImplementation(function (this: HTMLElement, force) {
            return force === undefined ? toggle.call(this) : toggle.call(this, Boolean(force));
          });

      return () => legacyToggle.mockRestore();
    });

    it('should keep a closed popover closed when force is false', () => {
      expect(popover.togglePopover({ force: false })).to.be.false;
      expect(popover.matches(':popover-open')).to.be.false;
    });

    it('should close an open popover when force is false', () => {
      popover.showPopover();

      expect(popover.togglePopover({ force: false })).to.be.false;
      expect(popover.matches(':popover-open')).to.be.false;
    });

    it('should keep an open popover open when force is true', () => {
      popover.showPopover();

      expect(popover.togglePopover({ force: true })).to.be.true;
      expect(popover.matches(':popover-open')).to.be.true;
    });

    it('should open and close when toggled twice with a source', async () => {
      expect(popover.togglePopover({ source })).to.be.true;
      await expect.poll(() => source.getAttribute('aria-expanded')).toBe('true');

      expect(popover.togglePopover({ source })).to.be.false;
      expect(popover.matches(':popover-open')).to.be.false;
    });
  });

  describe('source in the shadow DOM of another component', () => {
    const afterToggle = () => new Promise(resolve => setTimeout(resolve));

    let host: HTMLElement, source: HTMLElement;

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <div
            style="block-size: 200px; inline-size: 400px; inset: 200px auto auto 200px; position: fixed"></div>
          <sl-popover>Popover content</sl-popover>
        </div>
      `);

      host = el.querySelector('div')!;
      host.attachShadow({ mode: 'open' }).innerHTML =
        '<button style="block-size: 20px; inline-size: 60px; inset: 90px auto auto 300px; position: absolute">Open</button>';
      source = host.shadowRoot!.querySelector('button')!;
      popover = el.querySelector('sl-popover')!;
    });

    (['top', 'right', 'bottom', 'left'] as const).forEach(placement => {
      it(`should anchor the popover and its arrow to the source at the ${placement}`, async () => {
        popover.style.setProperty('position-area', `${placement} span-all`);
        popover.showPopover({ source });
        await afterToggle();

        const anchorRect = source.getBoundingClientRect(),
          arrowRect = popover.renderRoot.querySelector('[part="arrow"]')!.getBoundingClientRect(),
          popoverRect = popover.getBoundingClientRect(),
          style = getComputedStyle(popover),
          offset = parseFloat(style.getPropertyValue('--_offset')),
          border = parseFloat(style.getPropertyValue('--sl-size-borderWidth-default'));

        const sides = {
          top: [anchorRect.top - popoverRect.bottom, popoverRect.bottom - arrowRect.top],
          right: [popoverRect.left - anchorRect.right, arrowRect.right - popoverRect.left],
          bottom: [popoverRect.top - anchorRect.bottom, arrowRect.bottom - popoverRect.top],
          left: [anchorRect.left - popoverRect.right, popoverRect.right - arrowRect.left]
        };

        expect(popover.placement).to.equal(placement);
        expect(sides[placement][0]).to.be.closeTo(offset, 0.5);
        expect(sides[placement][1]).to.be.closeTo(border, 0.5);

        if (placement === 'top' || placement === 'bottom') {
          expect(arrowRect.left + arrowRect.width / 2).to.be.closeTo(
            anchorRect.left + anchorRect.width / 2,
            0.5
          );
        } else {
          expect(arrowRect.top + arrowRect.height / 2).to.be.closeTo(
            anchorRect.top + anchorRect.height / 2,
            0.5
          );
        }
      });
    });

    it('should set the ARIA attributes on the source while the popover is open', async () => {
      popover.togglePopover({ source });
      await afterToggle();

      expect(source).to.have.attribute('aria-expanded', 'true');
      expect(source.ariaDescribedByElements).to.deep.equal([popover]);
      expect(host).not.to.have.attribute('aria-expanded');
      expect(host).not.to.have.attribute('aria-describedby');

      popover.togglePopover();
      await afterToggle();

      expect(source).to.have.attribute('aria-expanded', 'false');
      expect(source.ariaDescribedByElements ?? []).to.deep.equal([]);
    });

    it('should anchor to an element in its own tree when it is reopened from there', async () => {
      const other = document.createElement('button');
      other.textContent = 'Other';
      other.style.cssText = 'inset: 20px auto auto 20px; position: fixed';
      el.append(other);

      popover.showPopover({ source });
      await afterToggle();
      popover.hidePopover();
      await afterToggle();

      expect(popover.style.positionAnchor).to.equal('');

      other.setAttribute('command', 'toggle-popover');
      other.setAttribute('commandfor', popover.id);
      other.click();
      await afterToggle();

      expect(popover.matches(':popover-open')).to.be.true;
      expect(getComputedStyle(other).anchorName).to.equal(popover.style.positionAnchor);
      expect(popover.renderRoot.querySelector('[part="arrow"]')).not.to.have.attribute('style');
      expect(source).to.have.attribute('aria-expanded', 'false');
    });
  });

  describe('Showing popover', () => {
    const hideOnClick = (event: Event & { target: HTMLElement }): void => {
      (event.target.nextElementSibling as HTMLElement).showPopover();
    };

    beforeEach(async () => {
      el = await fixture(html`
        <div>
          <sl-button popovertarget="popover-2" id="anchor2" variant="primary" @click=${hideOnClick}
            >Toggle popover</sl-button
          >
          <sl-popover id="popover-2"> Popover content </sl-popover>
        </div>
      `);

      button = el.querySelector('sl-button') as Button;
      popover = el.querySelector('sl-popover') as Popover;
    });

    it('should show the popover after showPopover was called', async () => {
      const clickEvent = new Event('click');
      button?.dispatchEvent(clickEvent);
      await popover.updateComplete;

      expect(popover?.matches(':popover-open')).to.be.true;
    });
  });
});
