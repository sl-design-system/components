import { configureLocalization, str } from '@lit/localize';
import { type Avatar } from '@sl-design-system/avatar';
import '@sl-design-system/avatar/register.js';
import { type Menu, type MenuItem } from '@sl-design-system/menu';
import '@sl-design-system/menu/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type AvatarMenu } from './avatar-menu.js';
import './register.js';

describe('sl-avatar-menu', () => {
  let el: AvatarMenu, avatar: Avatar;

  const trigger = () => el.getProxyTarget()!;
  const identity = () => el.renderRoot.querySelector<Avatar>('.identity sl-avatar')!;
  const triggerAvatar = () => el.renderRoot.querySelector<Avatar>('sl-avatar[slot="button"]')!;

  beforeEach(async () => {
    el = await fixture(html`
      <sl-avatar-menu>
        <sl-avatar slot="avatar" display-name="Alex Smith" href="#profile">
          alex@example.com
          <span slot="fallback">AS fallback</span>
        </sl-avatar>
        <sl-menu-item href="#settings">Settings</sl-menu-item>
        <sl-menu-item>Sign out</sl-menu-item>
        <hr />
        <sl-menu-item>
          Language
          <sl-menu slot="submenu"><sl-menu-item>English</sl-menu-item></sl-menu>
        </sl-menu-item>
      </sl-avatar-menu>
    `);
    avatar = el.querySelector<Avatar>('sl-avatar')!;
    await expect.poll(() => trigger()).toBeDefined();
    await expect
      .poll(() => page.getByRole('button', { name: 'Account menu, Alex Smith' }).query())
      .toBe(trigger());
    await expect.poll(() => identity()?.displayName).toBe('Alex Smith');
  });

  it('renders a named menu trigger, a linked identity and consumer items', async () => {
    const profile = el.renderRoot.querySelector<MenuItem>('.identity')!;
    await profile.updateComplete;
    expect(el).not.to.have.attribute('disabled');
    expect(trigger()).to.have.attribute('aria-haspopup', 'menu');
    expect(trigger()).to.have.attribute('aria-expanded', 'false');
    expect(el.menuButton.menu).to.have.attribute('role', 'menu');
    expect(triggerAvatar()).to.have.attribute('aria-hidden', 'true');
    expect(triggerAvatar()).to.have.attribute('image-only');
    expect(profile.renderRoot.querySelector('a')).to.have.attribute('href', '#profile');
    expect(identity().textContent).to.contain('alex@example.com');
    expect(identity().querySelector('[slot="fallback"]')).to.have.text('AS fallback');
    expect(triggerAvatar().querySelector('[slot="fallback"]')).to.have.text('AS fallback');
    expect(el.querySelectorAll(':scope > sl-menu-item')).to.have.length(3);
    await expect.poll(() => el.querySelector('hr')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('aligns linked and static identities consistently with the menu items', async () => {
    trigger().click();
    const item = el.querySelector<MenuItem>('sl-menu-item')!,
      inset = parseFloat(getComputedStyle(el).getPropertyValue('--sl-size-050')),
      identityOffset = () =>
        identity().getBoundingClientRect().left -
        item.renderRoot.querySelector('[part="wrapper"]')!.getBoundingClientRect().left;

    expect(identityOffset()).to.be.closeTo(inset, 0.1);
    avatar.href = undefined;
    await avatar.updateComplete;
    await expect.poll(() => el.renderRoot.querySelector('.identity.static')).toBeTruthy();
    expect(identityOffset()).to.be.closeTo(inset, 0.1);
  });

  it('reflects disabled updates and prevents opening until re-enabled', async () => {
    el.disabled = true;
    await el.updateComplete;
    await el.menuButton.updateComplete;
    await el.menuButton.button.updateComplete;
    expect(el).to.have.attribute('disabled');
    trigger().click();
    expect(el.menuButton.menu).not.to.match(':popover-open');
    el.disabled = false;
    await el.updateComplete;
    await el.menuButton.updateComplete;
    await el.menuButton.button.updateComplete;
    expect(el).not.to.have.attribute('disabled');
    trigger().click();
    expect(el.menuButton.menu).to.match(':popover-open');
  });

  it('uses the neutral hover and active colors without changing an aria-disabled button', async () => {
    el.style.setProperty('--sl-elevation-surface-raised-default', 'white');
    el.style.setProperty('--sl-color-background-neutral-interactive-plain', 'black');
    el.style.setProperty('--sl-opacity-interactive-plain-hover', '0.2');
    el.style.setProperty('--sl-opacity-interactive-plain-active', '0.4');
    el.style.setProperty('--sl-animation-button-duration', '0s');

    const reference = document.createElement('div'),
      color = (value: string) => {
        reference.style.background = value;
        return getComputedStyle(reference).backgroundColor;
      };
    document.body.append(reference);
    try {
      await userEvent.unhover(trigger());
      expect(getComputedStyle(trigger()).backgroundColor).to.equal(
        color('color-mix(in srgb, white, black 0%)')
      );
      await userEvent.hover(trigger());
      expect(getComputedStyle(trigger()).backgroundColor).to.equal(
        color('color-mix(in srgb, white, black 20%)')
      );
      trigger().focus();
      await userEvent.keyboard('[Space>]');
      expect(getComputedStyle(trigger()).backgroundColor).to.equal(
        color('color-mix(in srgb, white, black 40%)')
      );
      await userEvent.keyboard('[/Space]');
      el.ariaDisabled = 'true';
      await expect.poll(() => trigger().ariaDisabled).toBe('true');
      await userEvent.unhover(trigger());
      const disabledColor = getComputedStyle(trigger()).backgroundColor;
      await userEvent.hover(trigger());
      expect(getComputedStyle(trigger()).backgroundColor).to.equal(disabledColor);
    } finally {
      reference.remove();
    }
  });

  it('updates both avatar copies and the default label when properties change', async () => {
    avatar.displayName = 'Morgan Lee';
    avatar.displayInitials = 'ML';
    avatar.color = 'purple';
    avatar.emphasis = 'bold';
    avatar.shape = 'square';
    avatar.pictureUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    await avatar.updateComplete;
    await expect.poll(() => identity().displayName).toBe('Morgan Lee');
    await expect
      .poll(() => page.getByRole('button', { name: 'Account menu, Morgan Lee' }).query())
      .toBe(trigger());
    for (const copy of [identity(), triggerAvatar()]) {
      expect(copy.displayInitials).to.equal('ML');
      expect(copy.color).to.equal('purple');
      expect(copy.emphasis).to.equal('bold');
      expect(copy.shape).to.equal('square');
      expect(copy.pictureUrl).to.equal(avatar.pictureUrl);
    }
    avatar.pictureUrl = undefined;
    await avatar.updateComplete;
    await expect.poll(() => triggerAvatar().pictureUrl).toBeUndefined();
    expect(triggerAvatar().querySelector('[slot="fallback"]')).to.have.text('AS fallback');
  });

  it('tracks changes to avatar content, profile URL and replacement', async () => {
    const fallback = avatar.querySelector('[slot="fallback"]')!;
    fallback.textContent = 'New fallback';
    fallback.setAttribute('title', 'Updated fallback');
    avatar.href = undefined;
    await avatar.updateComplete;
    await expect.poll(() => el.renderRoot.querySelector('.identity.static')).toBeTruthy();
    await expect
      .poll(() => triggerAvatar().querySelector('[slot="fallback"]')?.textContent)
      .toBe('New fallback');
    expect(identity().querySelector('[slot="fallback"]')).to.have.attribute(
      'title',
      'Updated fallback'
    );
    expect(triggerAvatar().querySelector('[slot="fallback"]')).to.have.attribute(
      'title',
      'Updated fallback'
    );
    expect(identity().renderRoot.querySelector('a')).not.to.exist;

    const replacement = document.createElement('sl-avatar');
    replacement.slot = 'avatar';
    replacement.displayName = 'Jordan';
    replacement.href = '#new-profile';
    avatar.replaceWith(replacement);
    await expect.poll(() => identity()?.displayName).toBe('Jordan');
    await expect
      .poll(() => el.renderRoot.querySelector('.identity')?.getAttribute('href'))
      .toBe('#new-profile');
    await expect
      .poll(() => page.getByRole('button', { name: 'Account menu, Jordan' }).query())
      .toBe(trigger());
  });

  it('switches both copies to fallback when the source image fails', async () => {
    avatar.pictureUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    await avatar.updateComplete;
    await expect.poll(() => triggerAvatar().pictureUrl).toBe(avatar.pictureUrl);
    avatar.renderRoot.querySelector('img')!.dispatchEvent(new Event('error'));
    await avatar.updateComplete;
    await expect.poll(() => identity().pictureUrl).toBeUndefined();
    await expect.poll(() => triggerAvatar().pictureUrl).toBeUndefined();
    await identity().updateComplete;
    await triggerAvatar().updateComplete;
    expect(identity().renderRoot.querySelector('img')).not.to.exist;
    expect(triggerAvatar().renderRoot.querySelector('img')).not.to.exist;
    expect(triggerAvatar().querySelector('[slot="fallback"]')).to.have.text('AS fallback');
  });

  it('forwards an explicit aria-label and preserves it across avatar updates', async () => {
    el.setAttribute('aria-label', 'Open account');
    await expect.poll(() => trigger().getAttribute('aria-label')).toBe('Open account');
    avatar.displayName = 'Morgan';
    await avatar.updateComplete;
    await expect.poll(() => identity().displayName).toBe('Morgan');
    expect(trigger()).to.have.attribute('aria-label', 'Open account');
    el.removeAttribute('aria-label');
    await expect
      .poll(() => page.getByRole('button', { name: 'Account menu, Morgan' }).query())
      .toBe(trigger());
  });

  it('preserves an explicit label equal to the initial default when the name changes', async () => {
    el.setAttribute('aria-label', 'Account menu, Alex Smith');
    await expect.poll(() => trigger().getAttribute('aria-label')).toBe('Account menu, Alex Smith');
    avatar.displayName = 'Morgan Lee';
    await avatar.updateComplete;
    await expect.poll(() => identity().displayName).toBe('Morgan Lee');
    expect(trigger()).to.have.attribute('aria-label', 'Account menu, Alex Smith');
  });

  it('moves focus to the next item when the focused identity stops being a link', async () => {
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    const profile = el.renderRoot.querySelector<MenuItem>('.identity')!,
      nextItem = el.querySelector<MenuItem>('sl-menu-item')!;
    await expect.poll(() => profile.shadowRoot?.activeElement?.tagName).toBe('A');
    avatar.href = undefined;
    await avatar.updateComplete;
    await expect.poll(() => el.renderRoot.querySelector('.identity.static')).toBeTruthy();
    await expect.poll(() => nextItem.shadowRoot?.activeElement?.tagName).toBe('A');
    expect(el.menuButton.menu).to.match(':popover-open');
  });

  it('returns focus to the trigger when a focused identity loses its link and no items remain', async () => {
    const empty = await fixture<AvatarMenu>(html`
      <sl-avatar-menu>
        <sl-avatar slot="avatar" display-name="Alex Smith" href="#profile"></sl-avatar>
      </sl-avatar-menu>
    `);
    await expect.poll(() => empty.getProxyTarget()).toBeTruthy();
    const button = empty.getProxyTarget()!,
      account = empty.querySelector<Avatar>('sl-avatar')!;
    button.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect
      .poll(() => empty.renderRoot.querySelector('.identity')?.shadowRoot?.activeElement?.tagName)
      .toBe('A');
    account.href = undefined;
    await account.updateComplete;
    await expect.poll(() => empty.menuButton.button.shadowRoot?.activeElement).toBe(button);
  });

  it('uses an aria-label supplied before the trigger is initialized', async () => {
    const labelled = await fixture<AvatarMenu>(html`
      <sl-avatar-menu aria-label="My account">
        <sl-avatar slot="avatar" display-name="Alex"></sl-avatar>
      </sl-avatar-menu>
    `);
    await expect
      .poll(() => labelled.getProxyTarget()?.getAttribute('aria-label'))
      .toBe('My account');
  });

  it('forwards aria-labelledby references to the trigger', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`
      <div>
        <span id="account-label">Account options</span>
        <sl-avatar-menu aria-labelledby="account-label">
          <sl-avatar slot="avatar" display-name="Alex"></sl-avatar>
        </sl-avatar-menu>
      </div>
    `);
    const labelled = wrapper.querySelector<AvatarMenu>('sl-avatar-menu')!,
      label = wrapper.querySelector('#account-label');
    await expect.poll(() => labelled.getProxyTarget()?.ariaLabelledByElements?.[0]).toBe(label);
  });

  it('updates the default label when the locale changes', async () => {
    const { setLocale } = configureLocalization({
      sourceLocale: 'en',
      targetLocales: ['nl'],
      loadLocale: () =>
        Promise.resolve({
          templates: { 'sl.avatarMenu.accountMenu': str`Accountmenu, ${0}` }
        })
    });
    try {
      await setLocale('nl');
      await expect
        .poll(() => page.getByRole('button', { name: 'Accountmenu, Alex Smith' }).query())
        .toBe(trigger());
    } finally {
      await setLocale('en');
      await expect
        .poll(() => page.getByRole('button', { name: 'Account menu, Alex Smith' }).query())
        .toBe(trigger());
    }
  });

  it('opens with the keyboard, navigates items and restores focus on Escape', async () => {
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(el.menuButton.menu).to.match(':popover-open');
    const profile = el.renderRoot.querySelector<MenuItem>('.identity')!;
    await expect.poll(() => profile.shadowRoot?.activeElement?.tagName).toBe('A');
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).to.equal(el.querySelector('sl-menu-item'));
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => el.menuButton.menu.matches(':popover-open')).toBe(false);
    await expect.poll(() => el.menuButton.button.shadowRoot?.activeElement).toBe(trigger());
  });

  it('opens a static identity with no menu items by keyboard and pointer', async () => {
    const empty = await fixture<AvatarMenu>(html`
      <sl-avatar-menu>
        <sl-avatar slot="avatar" display-name="Alex Smith"></sl-avatar>
      </sl-avatar-menu>
    `);
    await expect.poll(() => empty.getProxyTarget()).toBeTruthy();
    const button = empty.getProxyTarget()!;
    button.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(empty.menuButton.menu).to.match(':popover-open');
    expect(empty.menuButton.button.shadowRoot?.activeElement).to.equal(button);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => empty.menuButton.menu.matches(':popover-open')).toBe(false);
    button.click();
    expect(empty.menuButton.menu).to.match(':popover-open');
  });

  it('opens and closes a consumer submenu using arrow keys', async () => {
    trigger().click();
    const parent = el.querySelectorAll<MenuItem>(':scope > sl-menu-item')[2],
      submenu = parent.querySelector<Menu>('sl-menu')!;
    await expect.poll(() => parent.submenu).toBe(submenu);
    parent.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(submenu).to.match(':popover-open');
    expect(document.activeElement).to.equal(submenu.querySelector('sl-menu-item'));
    submenu.setAttribute('actual-placement', 'right-start');
    await userEvent.keyboard('{ArrowLeft}');
    expect(submenu).not.to.match(':popover-open');
    expect(document.activeElement).to.equal(parent);
    expect(el.menuButton.menu).to.match(':popover-open');
  });

  it('activates a consumer link and closes without selecting it', async () => {
    const linkItem = el.querySelector<MenuItem>('sl-menu-item[href="#settings"]')!,
      onSelect = vi.fn(),
      onClick = vi.fn((event: Event) => event.preventDefault());
    el.addEventListener('sl-select', onSelect);
    linkItem.addEventListener('click', onClick);
    trigger().click();
    await linkItem.updateComplete;
    const link = linkItem.renderRoot.querySelector('a')!;
    expect(link).to.have.attribute('role', 'menuitem');
    expect(link).to.have.attribute('href', '#settings');
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();
    expect(linkItem.selected).not.to.be.true;
    expect(el.menuButton.menu).not.to.match(':popover-open');
  });

  it('activates the profile link with Enter without selecting it', async () => {
    const profile = el.renderRoot.querySelector<MenuItem>('.identity')!,
      onSelect = vi.fn(),
      onClick = vi.fn((event: Event) => event.preventDefault());
    profile.addEventListener('click', onClick);
    el.addEventListener('sl-select', onSelect);
    trigger().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => profile.shadowRoot?.activeElement?.tagName).toBe('A');
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();
    expect(profile.selected).not.to.be.true;
    expect(el.menuButton.menu).not.to.match(':popover-open');
  });

  it('activates an ordinary action without selecting it', () => {
    const action = el.querySelectorAll<MenuItem>(':scope > sl-menu-item')[1],
      onSelect = vi.fn(),
      onClick = vi.fn();
    action.addEventListener('click', onClick);
    el.addEventListener('sl-select', onSelect);
    trigger().click();
    action.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();
    expect(action).not.to.have.attribute('aria-checked');
    expect(action.selected).not.to.be.true;
    expect(el.menuButton.menu).not.to.match(':popover-open');
  });
});
