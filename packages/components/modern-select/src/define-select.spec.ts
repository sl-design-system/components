import { Select } from '@sl-design-system/select';
import { type SinonStub, stub } from 'sinon';
import { afterEach, describe, expect, it } from 'vitest';
import { defineSelect } from './define-select.js';
import { FallbackSelect } from './fallback-select.js';
import { ModernSelect } from './modern-select.js';
import './register.js';

describe('defineSelect()', () => {
  let supports: SinonStub | undefined;

  const mockSupport = (supported: boolean): void => {
    supports = stub(CSS, 'supports').returns(supported);
  };

  afterEach(() => {
    supports?.restore();
    supports = undefined;
  });

  it('should have registered <sl-select> by importing register.js', async () => {
    const ctor = await customElements.whenDefined('sl-select');

    expect(ctor.prototype).to.be.an.instanceof(
      CSS.supports('appearance', 'base-select') ? ModernSelect : FallbackSelect
    );
  });

  it('should register the modern select synchronously when supported', () => {
    mockSupport(true);

    void defineSelect('sl-test-supported');

    expect(customElements.get('sl-test-supported')!.prototype).to.be.an.instanceof(ModernSelect);
  });

  it('should register the current select when not supported', async () => {
    mockSupport(false);

    await defineSelect('sl-test-unsupported');

    expect(customElements.get('sl-test-unsupported')!.prototype).to.be.an.instanceof(Select);
  });

  it('should support registering multiple tag names', async () => {
    await defineSelect('sl-test-one');
    await defineSelect('sl-test-two');

    expect(customElements.get('sl-test-one')).to.exist;
    expect(customElements.get('sl-test-two')).to.exist;
  });

  it('should do nothing when the tag name is already registered', async () => {
    class Existing extends HTMLElement {}
    customElements.define('sl-test-existing', Existing);

    await defineSelect('sl-test-existing');

    expect(customElements.get('sl-test-existing')).to.equal(Existing);
  });

  it('should do nothing when the tag name is registered while loading the fallback', async () => {
    class Existing extends HTMLElement {}
    mockSupport(false);

    const defined = defineSelect('sl-test-race');
    customElements.define('sl-test-race', Existing);
    await defined;

    expect(customElements.get('sl-test-race')).to.equal(Existing);
  });
});
