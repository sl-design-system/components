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

    // These assertions wait for the asynchronous avatar and trigger setup.
    // oxlint-disable vitest/no-standalone-expect
    await expect.poll(() => trigger()).toBeDefined();
    await expect
      .poll(() => page.getByRole('button', { name: 'Account menu, Alex Smith' }).query())
      .toBe(trigger());
    await expect.poll(() => identity()?.displayName).toBe('Alex Smith');
    // oxlint-enable vitest/no-standalone-expect
  });

  describe('defaults', () => {
    it('should not be disabled', () => {
      expect(el.disabled).to.be.false;
      expect(el).not.to.have.attribute('disabled');
      expect(trigger()).not.to.have.attribute('disabled');
    });

    it('should have a closed menu and an accessible menu trigger', () => {
      expect(trigger()).to.have.attribute('aria-haspopup', 'menu');
      expect(trigger()).to.have.attribute('aria-expanded', 'false');
      expect(el.menuButton.menu).to.have.attribute('role', 'menu');
    });

    it('should hide the image-only trigger avatar from assistive technology', () => {
      expect(triggerAvatar()).to.have.attribute('aria-hidden', 'true');
      expect(triggerAvatar()).to.have.attribute('image-only');
    });

    it('should link the identity to the avatar profile', async () => {
      const profile = el.renderRoot.querySelector<MenuItem>('.identity')!;

      await profile.updateComplete;

      expect(profile.renderRoot.querySelector('a')).to.have.attribute('href', '#profile');
    });

    it('should copy the avatar subheading and fallback content', () => {
      expect(identity().textContent).to.contain('alex@example.com');
      expect(identity().querySelector('[slot="fallback"]')).to.have.text('AS fallback');
      expect(triggerAvatar().querySelector('[slot="fallback"]')).to.have.text('AS fallback');
    });

    it('should render consumer menu items', () => {
      expect(el.querySelectorAll(':scope > sl-menu-item')).to.have.length(3);
    });

    it('should hide separators from assistive technology', async () => {
      await expect.poll(() => el.querySelector('hr')?.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('disabled', () => {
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
  });

  describe('avatar', () => {
    it('should update the avatar name and default accessible label', async () => {
      avatar.displayName = 'Morgan Lee';

      await avatar.updateComplete;

      await expect.poll(() => identity().displayName).toBe('Morgan Lee');
      expect(triggerAvatar().displayName).to.equal('Morgan Lee');
      await expect
        .poll(() => page.getByRole('button', { name: 'Account menu, Morgan Lee' }).query())
        .toBe(trigger());
    });

    it('should synchronize the initials to the trigger and identity', async () => {
      avatar.displayInitials = 'ML';

      await avatar.updateComplete;

      await expect.poll(() => identity().displayInitials).toBe('ML');
      await expect.poll(() => triggerAvatar().displayInitials).toBe('ML');
    });

    it('should synchronize the color to the trigger and identity', async () => {
      avatar.color = 'purple';

      await avatar.updateComplete;

      await expect.poll(() => identity().color).toBe('purple');
      await expect.poll(() => triggerAvatar().color).toBe('purple');
    });

    it('should synchronize the emphasis to the trigger and identity', async () => {
      avatar.emphasis = 'bold';

      await avatar.updateComplete;

      await expect.poll(() => identity().emphasis).toBe('bold');
      await expect.poll(() => triggerAvatar().emphasis).toBe('bold');
    });

    it('should synchronize the shape to the trigger and identity', async () => {
      avatar.shape = 'square';

      await avatar.updateComplete;

      await expect.poll(() => identity().shape).toBe('square');
      await expect.poll(() => triggerAvatar().shape).toBe('square');
    });

    it('should synchronize the picture to the trigger and identity', async () => {
      avatar.pictureUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

      await avatar.updateComplete;

      await expect.poll(() => identity().pictureUrl).toBe(avatar.pictureUrl);
      await expect.poll(() => triggerAvatar().pictureUrl).toBe(avatar.pictureUrl);
    });

    it('should restore the fallback when the picture is removed', async () => {
      avatar.pictureUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

      await avatar.updateComplete;

      await expect.poll(() => triggerAvatar().pictureUrl).toBe(avatar.pictureUrl);

      avatar.pictureUrl = undefined;

      await avatar.updateComplete;

      await expect.poll(() => triggerAvatar().pictureUrl).toBeUndefined();
      expect(identity().pictureUrl).to.be.undefined;
      expect(triggerAvatar().querySelector('[slot="fallback"]')).to.have.text('AS fallback');
    });

    it('should update fallback content in the trigger and identity', async () => {
      const fallback = avatar.querySelector('[slot="fallback"]')!;

      fallback.textContent = 'New fallback';
      fallback.setAttribute('title', 'Updated fallback');

      await expect
        .poll(() => triggerAvatar().querySelector('[slot="fallback"]')?.textContent)
        .toBe('New fallback');
      expect(identity().querySelector('[slot="fallback"]')).to.have.text('New fallback');
      expect(identity().querySelector('[slot="fallback"]')).to.have.attribute(
        'title',
        'Updated fallback'
      );
      expect(triggerAvatar().querySelector('[slot="fallback"]')).to.have.attribute(
        'title',
        'Updated fallback'
      );
    });

    it('should show a static identity when the profile URL is removed', async () => {
      avatar.href = undefined;

      await avatar.updateComplete;

      await expect.poll(() => el.renderRoot.querySelector('.identity.static')).toBeTruthy();
      expect(identity().renderRoot.querySelector('a')).not.to.exist;
    });

    it('should update the identity, profile URL and label when the avatar is replaced', async () => {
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

    it('should clear the identity when the avatar is removed while disconnected', async () => {
      const parent = el.parentElement!,
        slotChanged = new Promise<void>(resolve =>
          el.renderRoot
            .querySelector('slot[name="avatar"]')!
            .addEventListener('slotchange', () => resolve(), { once: true })
        );

      el.remove();
      avatar.remove();
      await slotChanged;

      parent.append(el);
      await el.updateComplete;
      await identity().updateComplete;
      await triggerAvatar().updateComplete;

      expect(el.renderRoot.querySelector('.identity.static')).to.exist;
      expect(identity().displayName).to.be.undefined;
      expect(triggerAvatar().displayName).to.be.undefined;
      expect(triggerAvatar().querySelector('[slot="fallback"]')).not.to.exist;
      await expect
        .poll(() => page.getByRole('button', { name: 'Account menu,' }).query())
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
  });

  describe('accessibility', () => {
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

      await expect
        .poll(() => trigger().getAttribute('aria-label'))
        .toBe('Account menu, Alex Smith');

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

      await expect.poll(() => profile.renderRoot.querySelector(':focus')?.tagName).toBe('A');

      avatar.href = undefined;

      await avatar.updateComplete;

      await expect.poll(() => el.renderRoot.querySelector('.identity.static')).toBeTruthy();
      await expect.poll(() => nextItem.renderRoot.querySelector(':focus')?.tagName).toBe('A');
      expect(el.menuButton.menu).to.match(':popover-open');
    });

    it('should navigate to the next item after the focused identity stops being a link', async () => {
      trigger().focus();
      await userEvent.keyboard('{ArrowDown}');

      const profile = el.renderRoot.querySelector<MenuItem>('.identity')!,
        [settings, signOut] = el.querySelectorAll<MenuItem>(':scope > sl-menu-item');

      await expect.poll(() => profile.renderRoot.querySelector(':focus')?.tagName).toBe('A');

      const slotChanged = new Promise<void>(resolve =>
        el.menuButton.menu.renderRoot
          .querySelector('slot')!
          .addEventListener('slotchange', () => resolve(), { once: true })
      );

      avatar.href = undefined;

      await slotChanged;
      await expect.poll(() => settings.matches(':focus-within')).toBe(true);
      await userEvent.keyboard('{ArrowDown}');

      expect(signOut).to.match(':focus-within');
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
        .poll(
          () =>
            empty.renderRoot
              .querySelector<MenuItem>('.identity')
              ?.renderRoot.querySelector(':focus')?.tagName
        )
        .toBe('A');

      account.href = undefined;

      await account.updateComplete;

      await expect
        .poll(() => empty.menuButton.button.renderRoot.querySelector(':focus'))
        .toBe(button);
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
  });

  describe('menu interactions', () => {
    async function expectProfileNavigationAfterActionChange(change: () => void): Promise<void> {
      trigger().focus();
      await userEvent.keyboard('{ArrowDown}');

      const profile = el.renderRoot.querySelector<MenuItem>('.identity')!,
        settings = el.querySelector<MenuItem>('sl-menu-item[href="#settings"]')!;

      await expect.poll(() => profile.matches(':focus-within')).toBe(true);
      await userEvent.keyboard('{Escape}');
      await expect.poll(() => el.menuButton.menu.matches(':popover-open')).toBe(false);

      const slotChanged = new Promise<void>(resolve =>
        el.menuButton.menu.renderRoot
          .querySelector('slot')!
          .addEventListener('slotchange', () => resolve(), { once: true })
      );

      change();
      await slotChanged;

      trigger().focus();
      await userEvent.keyboard('{ArrowDown}');

      expect(profile).to.match(':focus-within');

      await userEvent.keyboard('{ArrowDown}');

      expect(settings).to.match(':focus-within');

      await userEvent.keyboard('{ArrowUp}');

      expect(profile).to.match(':focus-within');
    }

    it('should retain profile navigation when a consumer action is added', async () => {
      const item = document.createElement('sl-menu-item');
      item.textContent = 'New action';

      await expectProfileNavigationAfterActionChange(() => el.append(item));
    });

    it('should retain profile navigation when a consumer action is removed', async () => {
      const item = el.querySelectorAll<MenuItem>(':scope > sl-menu-item')[1];

      await expectProfileNavigationAfterActionChange(() => item.remove());
    });

    it('opens with the keyboard, navigates items and restores focus on Escape', async () => {
      trigger().focus();
      await userEvent.keyboard('{ArrowDown}');

      expect(el.menuButton.menu).to.match(':popover-open');

      const profile = el.renderRoot.querySelector<MenuItem>('.identity')!;

      await expect.poll(() => profile.renderRoot.querySelector(':focus')?.tagName).toBe('A');

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).to.equal(el.querySelector('sl-menu-item'));

      await userEvent.keyboard('{Escape}');

      await expect.poll(() => el.menuButton.menu.matches(':popover-open')).toBe(false);
      await expect
        .poll(() => el.menuButton.button.renderRoot.querySelector(':focus'))
        .toBe(trigger());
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
      expect(empty.menuButton.button.renderRoot.querySelector(':focus')).to.equal(button);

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
        onSelect = vi.fn<(event: Event) => void>(),
        onClick = vi.fn<(event: Event) => void>(event => event.preventDefault());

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
        onSelect = vi.fn<(event: Event) => void>(),
        onClick = vi.fn<(event: Event) => void>(event => event.preventDefault());

      profile.addEventListener('click', onClick);
      el.addEventListener('sl-select', onSelect);
      trigger().focus();

      await userEvent.keyboard('{Enter}');

      await expect.poll(() => profile.renderRoot.querySelector(':focus')?.tagName).toBe('A');

      await userEvent.keyboard('{Enter}');

      expect(onClick).toHaveBeenCalledOnce();
      expect(onSelect).not.toHaveBeenCalled();
      expect(profile.selected).not.to.be.true;
      expect(el.menuButton.menu).not.to.match(':popover-open');
    });

    it('activates an ordinary action without selecting it', () => {
      const action = el.querySelectorAll<MenuItem>(':scope > sl-menu-item')[1],
        onSelect = vi.fn<(event: Event) => void>(),
        onClick = vi.fn<(event: Event) => void>();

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
});
