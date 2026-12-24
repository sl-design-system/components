import { type CDPSession } from '@playwright/test';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { type TopBar } from './top-bar.js';
import './register.js';

describe('sl-top-bar', () => {
  let el: TopBar;

  beforeEach(async () => {
    await page.viewport(1232, 800);
    el = await fixture(html`
      <sl-top-bar>
        <div slot="identity" style="display: inline-flex; align-items: center; gap: 8px">
          <a class="fixture-logo" href="#home">Logo</a>
        </div>
        <button class="fixture-menu" slot="navigation">Menu</button>
        <a class="fixture-link" slot="navigation" href="#classes">Classes</a>
        <a class="fixture-link" slot="navigation" href="#materials">Materials</a>
        <div class="fixture-utilities" slot="utilities">
          <button class="fixture-school">School</button>
          <button class="fixture-search">Search</button>
          <button class="fixture-notifications">Notifications</button>
          <button class="fixture-profile">Profile</button>
        </div>
      </sl-top-bar>
    `);
    const styles = document.createElement('style');
    styles.textContent = `
      sl-top-bar .fixture-menu { display: none; }
      sl-top-bar:state(compact) .fixture-menu { display: inline-block; }
      sl-top-bar:state(compact) .fixture-link { display: none; }
      sl-top-bar .fixture-utilities { display: inline-flex; align-items: center; gap: 8px; }
      sl-top-bar .fixture-school:has(~ .fixture-search, ~ .fixture-notifications) { margin-inline-end: 8px; }
      sl-top-bar .fixture-profile { margin-inline-start: 8px; }
      sl-top-bar:state(compact) .fixture-school { display: none; }
      sl-top-bar:state(compact) .fixture-profile { margin-inline-start: 0; }
    `;
    el.append(styles);
    await el.updateComplete;
  });

  afterEach(async () => {
    document.scrollingElement!.scrollTop = 0;
    await page.viewport(1024, 768);
  });

  it('should expose a banner and a named navigation landmark', async () => {
    const nav = el.renderRoot.querySelector('nav')!;

    expect(el.elementInternals.role).to.equal('banner');
    expect(nav).not.to.have.attribute('hidden');
    expect(nav).to.have.attribute('aria-label', 'Primary navigation');

    el.navigationLabel = 'Product';
    await el.updateComplete;

    expect(nav).to.have.attribute('aria-label', 'Product');
  });

  it('should keep the desktop layout when the content fits in a smaller viewport', async () => {
    await page.viewport(768, 800);

    await expect.poll(() => el.querySelector('.fixture-link')!.getClientRects().length).to.equal(1);
    expect(el.querySelector('.fixture-menu')!.getClientRects()).to.have.length(0);
    expect(el.querySelector('.fixture-school')!.getClientRects()).not.to.have.length(0);
  });

  it('should use the desktop layout when all content fits', async () => {
    await page.viewport(901, 800);

    expect(el.getBoundingClientRect().height).to.equal(64);
    expect(el.querySelector('.fixture-menu')!.getClientRects()).to.have.length(0);
    expect(el.querySelector('.fixture-link')!.getClientRects()).not.to.have.length(0);
    expect(el.querySelector('.fixture-school')!.getClientRects()).not.to.have.length(0);
  });

  it.each([320, 360])(
    'should use the compact layout when content does not fit at %i pixels',
    async width => {
      await page.viewport(width, 800);
      await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

      expect(el.getBoundingClientRect().height).to.equal(56);
      expect(el.querySelector('.fixture-menu')!.getClientRects()).not.to.have.length(0);
      expect(el.querySelector('.fixture-link')!.getClientRects()).to.have.length(0);
      expect(el.querySelector('.fixture-school')!.getClientRects()).to.have.length(0);
      expect(el.querySelector('.fixture-profile')!.getClientRects()).not.to.have.length(0);
    }
  );

  it('should switch at the content width and restore desktop at an exact fit', async () => {
    el.style.inlineSize = 'max-content';
    const requiredWidth = Math.ceil(el.getBoundingClientRect().width);

    el.style.inlineSize = `${requiredWidth - 1}px`;
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

    el.style.inlineSize = `${requiredWidth}px`;
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    expect(el.querySelector('.fixture-link')!.getClientRects()).not.to.have.length(0);
  });

  it.each([
    ['identity'],
    ['navigation'],
    ['utilities'],
    ['identity', 'navigation'],
    ['identity', 'utilities'],
    ['navigation', 'utilities'],
    ['identity', 'navigation', 'utilities']
  ])('should measure an exact fit with slots %s', async (...slots) => {
    el = await fixture(html`<sl-top-bar style="inline-size: max-content"></sl-top-bar>`);
    for (const slot of slots) {
      const content = document.createElement('span');
      content.slot = slot;
      content.style.cssText = 'display: inline-block; inline-size: 80px';
      el.append(content);
    }
    await el.updateComplete;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const requiredWidth = Math.ceil(el.getBoundingClientRect().width);

    expect(requiredWidth).to.equal(24 + slots.length * 80 + (slots.length - 1) * 16);
    el.style.inlineSize = `${requiredWidth - 1}px`;
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    el.style.inlineSize = `${requiredWidth}px`;
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
  });

  it('should respond to container width independently of the viewport', async () => {
    el.style.inlineSize = '300px';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

    el.style.inlineSize = '1100px';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
  });

  it('should not show the compact menu for sparse content in a narrow viewport', async () => {
    await page.viewport(360, 800);
    el = await fixture(html`
      <sl-top-bar>
        <div slot="identity"><a href="#home">Logo</a></div>
        <a slot="navigation" href="#home">Home</a>
        <button slot="utilities">Profile</button>
      </sl-top-bar>
    `);
    await el.updateComplete;

    expect(el.elementInternals.states.has('compact')).to.be.false;
    expect(el.querySelector('[slot="navigation"]')!.getClientRects()).not.to.have.length(0);
    expect(el.querySelector('[slot="identity"]')!.getClientRects()).to.have.length(1);
  });

  it('should recalculate when hidden navigation content grows and shrinks', async () => {
    const link = el.querySelector<HTMLAnchorElement>('.fixture-link')!;
    link.textContent = 'W'.repeat(200);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

    el.style.inlineSize = '800px';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    link.textContent = 'Classes';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
  });

  it('should refresh hidden open shadow content without resizing', async () => {
    const school = document.createElement('span'),
      shadow = school.attachShadow({ mode: 'open' });
    school.className = 'fixture-school';
    shadow.textContent = 'W'.repeat(200);
    el = await fixture(
      html`<sl-top-bar style="inline-size: 300px"
        ><div class="fixture-utilities" slot="utilities">${school}</div></sl-top-bar
      >`
    );

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(school.getClientRects()).to.have.length(0);

    shadow.textContent = 'School';
    el.refresh();

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    expect(school.getClientRects()).to.have.length(1);
    expect(el.querySelector('.fixture-school')).to.equal(school);
    expect(el.getBoundingClientRect().width).to.equal(300);
  });

  it('should refresh hidden closed shadow content without resizing', async () => {
    const school = document.createElement('span'),
      shadow = school.attachShadow({ mode: 'closed' });
    school.className = 'fixture-school';
    shadow.textContent = 'W'.repeat(200);
    el = await fixture(
      html`<sl-top-bar style="inline-size: 300px"
        ><div class="fixture-utilities" slot="utilities">${school}</div></sl-top-bar
      >`
    );

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(school.getClientRects()).to.have.length(0);

    shadow.textContent = 'School';
    el.refresh();

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    expect(school.getClientRects()).to.have.length(1);
    expect(el.querySelector('.fixture-school')).to.equal(school);
    expect(el.getBoundingClientRect().width).to.equal(300);
  });

  it('should recalculate when slotted content is added and removed', async () => {
    const action = document.createElement('button');
    action.slot = 'utilities';
    action.style.inlineSize = '1000px';
    action.textContent = 'Additional school';
    el.append(action);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

    action.remove();
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
  });

  it('should keep arbitrary utilities together and let the consumer control their visibility', async () => {
    el = await fixture(html`
      <sl-top-bar style="inline-size: 250px">
        <a slot="navigation" href="#home" style="inline-size: 300px">Home</a>
        <div slot="utilities">
          <button>School</button>
          <button>Search</button>
          <button>Profile</button>
        </div>
      </sl-top-bar>
    `);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

    const buttons = el.querySelectorAll<HTMLButtonElement>('[slot="utilities"] button');
    expect(buttons).to.have.length(3);
    for (const button of buttons) {
      expect(button.getClientRects()).to.have.length(1);
    }

    buttons[0].focus();
    await userEvent.tab();
    expect(document.activeElement).to.equal(buttons[1]);
  });

  it('should remeasure when nested utilities content changes', async () => {
    el = await fixture(html`
      <sl-top-bar style="inline-size: 300px">
        <a slot="navigation" href="#home" style="inline-size: 100px">Home</a>
        <div slot="utilities"><span>School</span></div>
      </sl-top-bar>
    `);
    const label = el.querySelector<HTMLSpanElement>('[slot="utilities"] span')!;

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    label.textContent = 'W'.repeat(60);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    label.textContent = 'School';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
  });

  it('should show multiple controls and additional content inside the identity slot', async () => {
    const identity = el.querySelector<HTMLElement>('[slot="identity"]')!,
      additional = document.createElement('a'),
      logo = identity.querySelector<HTMLAnchorElement>('.fixture-logo')!;
    additional.href = '#product';
    additional.textContent = 'Product';
    identity.append(additional);

    await expect.poll(() => additional.getClientRects().length).to.equal(1);
    expect(logo.getClientRects()).to.have.length(1);

    await page.viewport(360, 800);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    expect(additional.getClientRects()).to.have.length(1);
    expect(logo.getClientRects()).to.have.length(1);

    expect(additional.getBoundingClientRect().left - logo.getBoundingClientRect().right).to.equal(
      8
    );
    logo.focus();
    await userEvent.tab();
    expect(document.activeElement).to.equal(additional);

    additional.remove();

    await expect.poll(() => additional.getClientRects().length).to.equal(0);
    expect(logo.getClientRects()).to.have.length(1);
  });

  it('should show arbitrary identity content without a logo', async () => {
    el = await fixture(html`
      <sl-top-bar style="inline-size: 200px">
        <div slot="identity"><button>Menu</button><span>Identity</span></div>
        <a slot="navigation" href="#home" style="inline-size: 300px">Home</a>
      </sl-top-bar>
    `);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    expect(el.querySelector('[slot="identity"] button')!.getClientRects()).to.have.length(1);
    expect(el.querySelector('[slot="identity"] span')!.getClientRects()).to.have.length(1);
  });

  it('should remeasure when assigned identity content changes size', async () => {
    el = await fixture(html`
      <sl-top-bar style="inline-size: 300px">
        <div slot="identity" style="inline-size: 100px"></div>
        <a slot="navigation" href="#home" style="inline-size: 100px">Home</a>
      </sl-top-bar>
    `);
    await el.updateComplete;
    const identity = el.querySelector<HTMLElement>('[slot="identity"]')!;

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    identity.style.inlineSize = '250px';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    identity.style.inlineSize = '100px';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
  });

  it('should remeasure when content inside the identity container changes', async () => {
    el = await fixture(html`
      <sl-top-bar style="inline-size: 300px">
        <div slot="identity"><span>Product</span></div>
        <a slot="navigation" href="#home" style="inline-size: 100px">Home</a>
      </sl-top-bar>
    `);
    const label = el.querySelector<HTMLSpanElement>('[slot="identity"] span')!;

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    label.textContent = 'W'.repeat(60);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    label.textContent = 'Product';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
  });

  it('should not reserve an identity gap when the slot is empty', async () => {
    el = await fixture(html`
      <sl-top-bar>
        <a slot="navigation" href="#home">Home</a>
      </sl-top-bar>
    `);
    await el.updateComplete;
    const navigation = el.querySelector('[slot="navigation"]')!;

    await expect
      .poll(() => navigation.getBoundingClientRect().left - el.getBoundingClientRect().left)
      .to.equal(12);
  });

  it('should match the desktop spacing between slots', () => {
    const logo = el.querySelector('.fixture-logo')!.getBoundingClientRect(),
      navigation = Array.from(el.querySelectorAll('.fixture-link'), link =>
        link.getBoundingClientRect()
      ),
      school = el.querySelector('.fixture-school')!.getBoundingClientRect(),
      search = el.querySelector('.fixture-search')!.getBoundingClientRect(),
      notifications = el.querySelector('.fixture-notifications')!.getBoundingClientRect(),
      profile = el.querySelector('.fixture-profile')!.getBoundingClientRect(),
      bar = el.getBoundingClientRect();

    expect(logo.left - bar.left).to.equal(12);
    expect(navigation[0].left - logo.right).to.equal(16);
    expect(navigation[1].left - navigation[0].right).to.equal(8);
    expect(search.left - school.right).to.equal(16);
    expect(notifications.left - search.right).to.equal(8);
    expect(profile.left - notifications.right).to.equal(16);
    expect(bar.right - profile.right).to.equal(12);
  });

  it('should expand the navigation area into the available space', () => {
    const nav = el.renderRoot.querySelector('nav')!,
      navigation = nav.getBoundingClientRect(),
      links = el.renderRoot.querySelector('slot[name="navigation"]')!.getBoundingClientRect(),
      utilities = el.querySelector('[slot="utilities"]')!.getBoundingClientRect();

    expect(navigation.width).to.be.greaterThan(links.width);
    expect(
      utilities.left - (navigation.right - parseFloat(getComputedStyle(nav).paddingRight))
    ).to.equal(16);
  });

  it.each([
    { width: 1232, scroll: 0, height: 64 },
    { width: 360, scroll: 0, height: 56 },
    { width: 360, scroll: 100, height: 48 }
  ])(
    'should vertically center slots at $width pixels and scroll position $scroll',
    async ({ width, scroll, height }) => {
      await page.viewport(width, 800);
      const container = await fixture<HTMLDivElement>(html`
          <div style="block-size: 300px; overflow-y: auto">
            <sl-top-bar>
              <a slot="identity" href="#home" style="display: inline-flex; block-size: 44px"
                >Logo</a
              >
              <a
                slot="navigation"
                href="#classes"
                style="display: inline-flex; block-size: 44px; inline-size: 800px"
                >Classes</a
              >
              <button slot="utilities" style="block-size: 44px">Profile</button>
            </sl-top-bar>
            <div style="block-size: 1500px"></div>
          </div>
        `),
        topBar = container.querySelector<TopBar>('sl-top-bar')!;
      await expect
        .poll(() => topBar.elementInternals.states.has('compact'))
        .to.equal(width === 360);
      container.scrollTop = scroll;
      await expect.poll(() => topBar.getBoundingClientRect().height).to.equal(height);

      const bar = topBar.getBoundingClientRect(),
        center = (bar.top + bar.bottom) / 2;
      for (const element of topBar.querySelectorAll('[slot]')) {
        const bounds = element.getBoundingClientRect();
        expect((bounds.top + bounds.bottom) / 2).to.equal(center);
      }
    }
  );

  it('should match the compact spacing between slots', async () => {
    await page.viewport(360, 800);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

    const menu = el.querySelector('.fixture-menu')!.getBoundingClientRect(),
      logo = el.querySelector('.fixture-logo')!.getBoundingClientRect(),
      search = el.querySelector('.fixture-search')!.getBoundingClientRect(),
      notifications = el.querySelector('.fixture-notifications')!.getBoundingClientRect(),
      profile = el.querySelector('.fixture-profile')!.getBoundingClientRect(),
      identity = el.renderRoot.querySelector('slot[name="identity"]')!.getBoundingClientRect(),
      utilities = el.querySelector('[slot="utilities"]')!.getBoundingClientRect(),
      bar = el.getBoundingClientRect();

    expect(menu.left - bar.left).to.equal(6);
    expect(logo.left - menu.right).to.equal(16);
    expect(utilities.left - identity.right).to.equal(16);
    expect(notifications.left - search.right).to.equal(8);
    expect(profile.left - notifications.right).to.equal(8);
    expect(bar.right - profile.right).to.equal(6);
  });

  it('should keep one group gap when icon controls are absent and no trailing gap without a profile', async () => {
    el.querySelector('.fixture-search')!.remove();
    el.querySelector('.fixture-notifications')!.remove();

    await expect
      .poll(() => {
        const school = el.querySelector('.fixture-school')!.getBoundingClientRect(),
          profile = el.querySelector('.fixture-profile')!.getBoundingClientRect();
        return profile.left - school.right;
      })
      .to.equal(16);

    el.querySelector('.fixture-profile')!.remove();

    await expect
      .poll(
        () =>
          el.getBoundingClientRect().right -
          el.querySelector('.fixture-school')!.getBoundingClientRect().right
      )
      .to.equal(12);
  });

  it('should remove empty slots and the empty navigation landmark from layout', async () => {
    el = await fixture(html`<sl-top-bar><a slot="identity" href="#home">Logo</a></sl-top-bar>`);
    await el.updateComplete;

    expect(el.renderRoot.querySelector('nav')).to.have.attribute('hidden');
    expect(el.renderRoot.querySelector('slot[name="utilities"]')!.getClientRects()).to.have.length(
      0
    );

    const action = document.createElement('button');
    action.slot = 'utilities';
    action.textContent = 'Search';
    el.append(action);
    await expect.poll(() => action.getClientRects().length).to.equal(1);

    action.remove();

    await expect
      .poll(() => el.renderRoot.querySelector('slot[name="utilities"]')!.getClientRects().length)
      .to.equal(0);
  });

  it('should update the navigation landmark when links are added and removed', async () => {
    el.querySelectorAll('[slot="navigation"]').forEach(link => link.remove());

    await expect
      .poll(() => el.renderRoot.querySelector('nav')!.hasAttribute('hidden'))
      .to.equal(true);

    const link = document.createElement('a');
    link.slot = 'navigation';
    link.href = '#classes';
    link.textContent = 'Classes';
    el.append(link);

    await expect
      .poll(() => el.renderRoot.querySelector('nav')!.hasAttribute('hidden'))
      .to.equal(false);
  });

  it('should skip hidden menu content in desktop keyboard navigation', async () => {
    const logo = el.querySelector<HTMLAnchorElement>('.fixture-logo')!;
    logo.focus();

    await userEvent.tab();

    expect(document.activeElement).to.equal(el.querySelector('.fixture-link'));
  });

  it('should switch to compact instead of squeezing long navigation', async () => {
    const link = el.querySelector<HTMLAnchorElement>('.fixture-link')!,
      profile = el.querySelector<HTMLButtonElement>('.fixture-profile')!;
    el.style.inlineSize = '901px';
    link.style.inlineSize = '1200px';
    link.style.flexShrink = '0';

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    expect(el.querySelector('.fixture-link')!.getClientRects()).to.have.length(0);
    expect(profile.getBoundingClientRect().right).to.be.at.most(el.getBoundingClientRect().right);
  });

  it.each([false, true])(
    'should keep outward navigation focus rings inside the scrollport (overflow: %s)',
    async overflow => {
      const nav = el.renderRoot.querySelector('nav')!,
        links = Array.from(el.querySelectorAll<HTMLAnchorElement>('.fixture-link'));

      if (overflow) {
        nav.style.maxInlineSize = '128px';
      }

      for (const link of links) {
        link.style.cssText = `
          display: inline-flex;
          inline-size: 120px;
          flex-shrink: 0;
          outline: var(--sl-size-borderWidth-focusRing) solid blue;
          outline-offset: var(--sl-size-outlineOffset-default);
        `;
      }

      links[0].focus();

      for (const link of links) {
        expect(document.activeElement).to.equal(link);

        await expect
          .poll(() => {
            const bounds = nav.getBoundingClientRect(),
              rect = link.getBoundingClientRect(),
              style = getComputedStyle(link),
              ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);

            return Math.min(
              rect.left - ring - bounds.left,
              bounds.right - rect.right - ring,
              rect.top - ring - bounds.top,
              bounds.bottom - rect.bottom - ring
            );
          })
          .to.be.at.least(0);

        await userEvent.tab();
      }

      expect(nav.scrollHeight).to.equal(nav.clientHeight);

      if (overflow) {
        expect(nav.scrollWidth).to.be.greaterThan(nav.clientWidth);
      } else {
        expect(nav.scrollWidth).to.equal(nav.clientWidth);
      }
    }
  );

  it('should skip hidden navigation and school controls in compact keyboard navigation', async () => {
    await page.viewport(360, 800);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    const menu = el.querySelector<HTMLButtonElement>('.fixture-menu')!;
    menu.focus();

    await userEvent.tab();

    expect(document.activeElement).to.equal(el.querySelector('.fixture-logo'));

    await userEvent.tab();

    expect(document.activeElement).to.equal(el.querySelector('.fixture-search'));

    await userEvent.tab({ shift: true });
    expect(document.activeElement).to.equal(el.querySelector('.fixture-logo'));
    await userEvent.tab({ shift: true });
    expect(document.activeElement).to.equal(menu);
  });

  it('should preserve slotted controls and their listeners across resizing', async () => {
    const profile = el.querySelector<HTMLButtonElement>('.fixture-profile')!,
      onClick = spy();
    profile.addEventListener('click', onClick);

    await page.viewport(360, 800);
    await page.viewport(1232, 800);
    profile.click();

    expect(el.querySelector('.fixture-profile')).to.equal(profile);
    expect(onClick).to.have.been.calledOnce;
  });

  it('should preserve focus and listeners on visible content while changing slot order', async () => {
    const logo = el.querySelector<HTMLAnchorElement>('.fixture-logo')!,
      onClick = spy();
    logo.addEventListener('click', onClick);
    logo.focus();

    await page.viewport(360, 800);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    expect(document.activeElement).to.equal(logo);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).to.equal(el.querySelector('.fixture-menu'));

    logo.focus();
    await page.viewport(1232, 800);
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    expect(document.activeElement).to.equal(logo);
    await userEvent.tab();
    expect(document.activeElement).to.equal(el.querySelector('.fixture-link'));
    logo.click();
    expect(onClick).to.have.been.calledOnce;
  });

  it('should preserve focused navigation and its landmark when the layout changes', async () => {
    el = await fixture(html`
      <sl-top-bar style="inline-size: 800px">
        <a slot="identity" href="#home" style="display: inline-block; inline-size: 300px">Logo</a>
        <button slot="navigation">Menu</button>
      </sl-top-bar>
    `);
    await el.updateComplete;
    const menu = el.querySelector<HTMLButtonElement>('button')!,
      nav = el.renderRoot.querySelector('nav')!;
    menu.focus();
    el.style.inlineSize = '250px';

    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);
    expect(document.activeElement).to.equal(menu);
    expect(nav).not.to.have.attribute('hidden');
    el.navigationLabel = 'Product';
    await el.updateComplete;
    expect(nav).to.have.attribute('aria-label', 'Product');

    el.style.inlineSize = '800px';
    await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(false);
    expect(document.activeElement).to.equal(menu);
  });

  describe('sticky scrolling', () => {
    it('should animate only scroll-driven compact height changes', async () => {
      const session = cdp() as Pick<CDPSession, 'send'>;
      await session.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }]
      });

      try {
        await page.viewport(360, 800);
        const container = await fixture<HTMLDivElement>(html`
            <div style="block-size: 300px; overflow-y: auto">
              <sl-top-bar>
                <a slot="navigation" href="#home" style="display: inline-block; inline-size: 800px"
                  >Home</a
                >
              </sl-top-bar>
              <div style="block-size: 1500px">Page content</div>
            </div>
          `),
          topBar = container.querySelector<TopBar>('sl-top-bar')!,
          bar = topBar.renderRoot.querySelector<HTMLElement>('[part="bar"]')!,
          content = container.lastElementChild!;

        await expect.poll(() => topBar.elementInternals.states.has('compact')).to.equal(true);
        expect(bar.getBoundingClientRect().height).to.equal(56);
        expect(bar.getAnimations()).to.have.length(0);

        await page.viewport(1232, 800);
        await expect.poll(() => topBar.elementInternals.states.has('compact')).to.equal(false);
        expect(bar.getBoundingClientRect().height).to.equal(64);
        expect(bar.getAnimations()).to.have.length(0);

        await page.viewport(360, 800);
        await expect.poll(() => topBar.elementInternals.states.has('compact')).to.equal(true);
        expect(bar.getBoundingClientRect().height).to.equal(56);
        expect(bar.getAnimations()).to.have.length(0);

        const contentTop = content.getBoundingClientRect().top;
        container.scrollTop = 1;
        await expect.poll(() => bar.getAnimations().length).to.be.greaterThan(0);
        expect(container.scrollTop).to.equal(1);
        expect(content.getBoundingClientRect().top + container.scrollTop).to.be.closeTo(
          contentTop,
          0.1
        );
        await expect.poll(() => bar.getBoundingClientRect().height).to.equal(48);
        await expect
          .poll(() => topBar.elementInternals.states.has('scroll-transition'))
          .to.equal(false);

        container.scrollTop = 0;
        await expect.poll(() => bar.getAnimations().length).to.be.greaterThan(0);
        await expect.poll(() => bar.getBoundingClientRect().height).to.equal(56);
        await expect
          .poll(() => topBar.elementInternals.states.has('scroll-transition'))
          .to.equal(false);
      } finally {
        await session.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
        });
      }
    });

    it.each([
      { width: 360, compact: true },
      { width: 768, compact: true },
      { width: 1232, compact: false }
    ])(
      'should stick to a scrollable parent and use the scrolled height at $width pixels',
      async ({ width, compact }) => {
        await page.viewport(width, 800);
        const container = await fixture<HTMLDivElement>(html`
            <div style="block-size: 300px; overflow-y: auto">
              <sl-top-bar>
                <a
                  slot="navigation"
                  href="#classes"
                  style="display: inline-block; inline-size: 800px"
                  >Classes</a
                >
                <button slot="utilities" style="block-size: 44px">Profile</button>
              </sl-top-bar>
              <div style="block-size: 1500px">Page content</div>
            </div>
          `),
          topBar = container.querySelector<TopBar>('sl-top-bar')!,
          bar = topBar.renderRoot.querySelector('[part="bar"]')!,
          profile = topBar.querySelector<HTMLButtonElement>('button')!,
          content = container.lastElementChild!,
          onClick = spy();
        await topBar.updateComplete;
        profile.addEventListener('click', onClick);
        profile.focus({ preventScroll: true });

        await expect.poll(() => topBar.elementInternals.states.has('compact')).to.equal(compact);
        const contentTop = content.getBoundingClientRect().top;

        expect(topBar.getBoundingClientRect().height).to.equal(compact ? 56 : 64);
        expect(profile.getBoundingClientRect().top - topBar.getBoundingClientRect().top).to.equal(
          compact ? 6 : 10
        );
        expect(
          topBar.getBoundingClientRect().bottom - profile.getBoundingClientRect().bottom
        ).to.equal(compact ? 6 : 10);
        expect(
          topBar.getBoundingClientRect().right - profile.getBoundingClientRect().right
        ).to.equal(compact ? 6 : 12);

        container.scrollTop = 1;
        await expect.poll(() => bar.getBoundingClientRect().height).to.equal(compact ? 48 : 64);
        expect(topBar.getBoundingClientRect().height).to.equal(compact ? 48 : 64);

        container.scrollTop = 100;
        await expect
          .poll(() => topBar.getBoundingClientRect().top - container.getBoundingClientRect().top)
          .to.equal(0);

        await expect.poll(() => topBar.elementInternals.states.has('scrolled')).to.equal(true);
        expect(profile.getBoundingClientRect().top - topBar.getBoundingClientRect().top).to.equal(
          compact ? 2 : 10
        );
        expect(
          bar.getBoundingClientRect().bottom - profile.getBoundingClientRect().bottom
        ).to.equal(compact ? 2 : 10);
        expect(
          topBar.getBoundingClientRect().right - profile.getBoundingClientRect().right
        ).to.equal(compact ? 6 : 12);
        expect(content.getBoundingClientRect().top + container.scrollTop).to.equal(contentTop);
        expect(document.activeElement).to.equal(profile);
        profile.click();
        expect(onClick).to.have.been.calledOnce;

        container.scrollTop = 0;
        await expect.poll(() => bar.getBoundingClientRect().height).to.equal(compact ? 56 : 64);
        await expect.poll(() => topBar.elementInternals.states.has('scrolled')).to.equal(false);
      }
    );

    it('should follow page scrolling and restore the full compact height at the top', async () => {
      await page.viewport(360, 800);
      const container = el.parentElement!,
        bar = el.renderRoot.querySelector('[part="bar"]')!,
        profile = el.querySelector<HTMLButtonElement>('.fixture-profile')!;
      container.style.minBlockSize = '2000px';
      profile.focus({ preventScroll: true });

      document.scrollingElement!.scrollTop = 100;

      await expect.poll(() => bar.getBoundingClientRect().height).to.equal(48);
      await expect.poll(() => el.getBoundingClientRect().top).to.equal(0);
      expect(document.activeElement).to.equal(profile);

      document.scrollingElement!.scrollTop = 0;

      await expect.poll(() => bar.getBoundingClientRect().height).to.equal(56);
    });

    it('should keep the host and bar edges aligned throughout the compact height animation', async () => {
      await page.viewport(360, 800);
      await expect.poll(() => el.elementInternals.states.has('compact')).to.equal(true);

      const container = el.parentElement!,
        bar = el.renderRoot.querySelector<HTMLElement>('[part="bar"]')!;
      container.style.minBlockSize = '2000px';

      document.scrollingElement!.scrollTop = 1;
      await expect.poll(() => bar.getBoundingClientRect().height).to.equal(48);

      // Sample the height animation deterministically, even when reduced motion is enabled.
      const animation = bar.animate([{ blockSize: '56px' }, { blockSize: '48px' }], {
        duration: 200,
        fill: 'both'
      });
      animation.pause();

      try {
        for (const time of [0, 50, 100, 150, 200, 150, 100, 50, 0]) {
          animation.currentTime = time;

          expect(el.getBoundingClientRect().height).to.equal(bar.getBoundingClientRect().height);
          expect(el.getBoundingClientRect().bottom).to.equal(bar.getBoundingClientRect().bottom);
        }
      } finally {
        animation.cancel();
      }
    });

    it.each([false, true])(
      'should preserve space next to content margins on the first scroll pixel (page: %s)',
      async pageScroll => {
        await page.viewport(360, 800);
        const container = await fixture<HTMLDivElement>(html`
            <div style=${pageScroll ? '' : 'block-size: 300px; overflow-y: auto'}>
              <sl-top-bar>
                <a slot="navigation" href="#home" style="display: inline-block; inline-size: 800px"
                  >Home</a
                >
              </sl-top-bar>
              <p style="margin-block: 16px; block-size: 1500px">Page content</p>
            </div>
          `),
          topBar = container.querySelector<TopBar>('sl-top-bar')!,
          bar = topBar.renderRoot.querySelector('[part="bar"]')!,
          content = container.lastElementChild!,
          scrollArea = pageScroll ? document.scrollingElement! : container;

        await expect.poll(() => topBar.elementInternals.states.has('compact')).to.equal(true);
        const contentTop = content.getBoundingClientRect().top + scrollArea.scrollTop;

        scrollArea.scrollTop = 1;

        await expect.poll(() => bar.getBoundingClientRect().height).to.equal(48);
        expect(scrollArea.scrollTop).to.equal(1);
        expect(topBar.getBoundingClientRect().height).to.equal(48);
        expect(content.getBoundingClientRect().top + scrollArea.scrollTop).to.equal(contentTop);

        scrollArea.scrollTop = 0;

        await expect.poll(() => bar.getBoundingClientRect().height).to.equal(56);
        expect(content.getBoundingClientRect().top).to.equal(contentTop);
      }
    );

    it('should use the new scroll area when reconnected and ignore scrolls while disconnected', async () => {
      await page.viewport(360, 800);
      const container = await fixture<HTMLDivElement>(html`
          <div style="block-size: 300px; overflow-y: auto">
            <sl-top-bar>
              <a slot="navigation" href="#classes" style="display: inline-block; inline-size: 800px"
                >Classes</a
              >
              <button slot="utilities">Profile</button>
            </sl-top-bar>
            <div style="block-size: 1500px">Page content</div>
          </div>
        `),
        topBar = container.querySelector<TopBar>('sl-top-bar')!,
        other = await fixture<HTMLDivElement>(html`
          <div style="block-size: 300px; overflow-y: auto">
            <div style="block-size: 1500px">Other content</div>
          </div>
        `);
      await topBar.updateComplete;
      topBar.remove();

      container.scrollTop = 100;
      container.dispatchEvent(new Event('scroll'));
      expect(topBar.elementInternals.states.has('scrolled')).to.be.false;

      other.scrollTop = 100;
      other.prepend(topBar);
      await topBar.updateComplete;

      await expect
        .poll(() => topBar.renderRoot.querySelector('[part="bar"]')!.getBoundingClientRect().height)
        .to.equal(48);

      container.scrollTop = 0;
      container.dispatchEvent(new Event('scroll'));
      expect(topBar.elementInternals.states.has('scrolled')).to.be.true;

      other.scrollTop = 0;
      await expect
        .poll(() => topBar.renderRoot.querySelector('[part="bar"]')!.getBoundingClientRect().height)
        .to.equal(56);
    });

    it('should find a scroll area outside a shadow root', async () => {
      await page.viewport(360, 800);
      const container = await fixture<HTMLDivElement>(html`
          <div style="block-size: 300px; overflow-y: auto">
            <div class="host"></div>
          </div>
        `),
        shadow = container.querySelector('.host')!.attachShadow({ mode: 'open' }),
        topBar = document.createElement('sl-top-bar'),
        link = document.createElement('a'),
        content = document.createElement('div');
      link.slot = 'navigation';
      link.href = '#classes';
      link.textContent = 'Classes';
      link.style.cssText = 'display: inline-block; inline-size: 800px';
      topBar.append(link);
      content.style.blockSize = '1500px';
      shadow.append(topBar, content);
      await topBar.updateComplete;

      container.scrollTop = 100;

      await expect
        .poll(() => topBar.renderRoot.querySelector('[part="bar"]')!.getBoundingClientRect().height)
        .to.equal(48);
      await expect
        .poll(() => topBar.getBoundingClientRect().top - container.getBoundingClientRect().top)
        .to.equal(0);
    });
  });
});
