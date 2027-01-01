import { beforeEach, describe, expect, it } from 'vitest';
import { DisabledElements } from './disabled-elements.js';

describe('DisabledElements', () => {
  let disabledElements: DisabledElements,
    first: { disabled?: boolean },
    second: { disabled?: boolean };

  beforeEach(() => {
    disabledElements = new DisabledElements();
    first = {};
    second = { disabled: true };
  });

  it('should disable all elements', () => {
    disabledElements.update([first, second], true);

    expect(first.disabled).to.be.true;
    expect(second.disabled).to.be.true;
  });

  it('should only enable the elements it has disabled', () => {
    disabledElements.update([first, second], true);
    disabledElements.update([first, second], true);
    disabledElements.update([first, second], false);

    expect(first.disabled).to.be.false;
    expect(second.disabled).to.be.true;
  });

  it('should not change anything when it was never disabled', () => {
    disabledElements.update([first, second], false);

    expect(first.disabled).to.be.undefined;
    expect(second.disabled).to.be.true;
  });

  it('should forget about an element after enabling it', () => {
    disabledElements.update([first], true);
    disabledElements.update([first], false);
    first.disabled = true;
    disabledElements.update([first], false);

    expect(first.disabled).to.be.true;
  });
});
