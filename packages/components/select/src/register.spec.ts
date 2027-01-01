import { describe, expect, it } from 'vitest';

describe('register', () => {
  it('should not register <sl-select> when it is already registered', async () => {
    class Existing extends HTMLElement {}
    customElements.define('sl-select', Existing);

    await import('./register.js');

    expect(customElements.get('sl-select')).to.equal(Existing);
    expect(customElements.get('sl-option')).to.exist;
  });
});
