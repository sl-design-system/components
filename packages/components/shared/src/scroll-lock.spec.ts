import { afterEach, describe, expect, it } from 'vitest';
import { lockScroll, unlockScroll } from './scroll-lock.js';

describe('scroll lock', () => {
  const { style } = document.documentElement,
    a = document.createElement('div'),
    b = document.createElement('div');

  afterEach(() => {
    unlockScroll(a);
    unlockScroll(b);
    style.removeProperty('overflow');
  });

  it('should lock and unlock the page', () => {
    lockScroll(a);
    expect(style.overflow).to.equal('hidden');

    unlockScroll(a);
    expect(style.overflow).to.equal('');
  });

  it('should stay locked until the last owner unlocks', () => {
    lockScroll(a);
    lockScroll(b);

    unlockScroll(a);
    expect(style.overflow).to.equal('hidden');

    unlockScroll(b);
    expect(style.overflow).to.equal('');
  });

  it('should count an owner once', () => {
    lockScroll(a);
    lockScroll(a);

    unlockScroll(a);
    expect(style.overflow).to.equal('');
  });

  it('should ignore an owner that did not lock the page', () => {
    style.overflow = 'clip';

    unlockScroll(a);
    expect(style.overflow).to.equal('clip');
  });

  it('should restore the inline styles of the page', () => {
    style.setProperty('overflow-y', 'scroll', 'important');

    lockScroll(a);
    expect(style.overflowX).to.equal('hidden');
    expect(style.overflowY).to.equal('hidden');

    unlockScroll(a);
    expect(style.overflowX).to.equal('');
    expect(style.overflowY).to.equal('scroll');
    expect(style.getPropertyPriority('overflow-y')).to.equal('important');
  });
});
