import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, css, html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { OverflowController, type OverflowState } from './overflow.js';

class OverflowTestElement extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      gap: 10px;
    }

    ::slotted(*) {
      flex-shrink: 0;
      inline-size: 100px;
    }
  `;

  apply = spy((state: OverflowState) => {
    this.items.forEach((item, index) => (item.style.display = state.visible[index] ? '' : 'none'));
  });

  controller = new OverflowController(this, {
    apply: state => this.apply(state),
    availableSize: () => this.clientWidth,
    enabled: () => this.enabled,
    items: () => this.items,
    overflowSize: gap => 40 + gap,
    reveal: () => this.items.forEach(item => (item.style.display = ''))
  });

  enabled = true;

  get items(): HTMLElement[] {
    return Array.from(this.children) as HTMLElement[];
  }

  get visible(): boolean[] {
    return this.items.map(item => item.style.display !== 'none');
  }

  override render(): TemplateResult {
    return html`<slot></slot>`;
  }
}

customElements.define('overflow-test-element', OverflowTestElement);

describe('OverflowController', () => {
  let el: OverflowTestElement, parent: HTMLElement;

  /** Wait for the resize observer, and an update it may have scheduled for the next frame. */
  const settle = async (): Promise<void> => {
    for (let i = 0; i < 3; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  };

  beforeEach(async () => {
    parent = await fixture(html`
      <div style="inline-size: 320px">
        <overflow-test-element>
          <div></div>
          <div></div>
          <div></div>
        </overflow-test-element>
      </div>
    `);
    el = parent.querySelector('overflow-test-element')!;

    await settle();
  });

  it('should show all items when they fit', () => {
    expect(el.visible).to.deep.equal([true, true, true]);
  });

  it('should pass the measurements to the host', () => {
    expect(el.apply.lastCall.args[0]).to.deep.equal({
      availableSize: 320,
      gap: 10,
      overflowing: false,
      overflowSize: 50,
      sizes: [100, 100, 100],
      visible: [true, true, true]
    });
  });

  it('should update when the host resizes', async () => {
    parent.style.inlineSize = '300px';
    await settle();

    expect(el.visible).to.deep.equal([true, true, false]);

    parent.style.inlineSize = '320px';
    await settle();

    expect(el.visible).to.deep.equal([true, true, true]);
  });

  it('should not update when only the height changes', async () => {
    el.apply.resetHistory();
    parent.style.blockSize = '200px';
    el.style.blockSize = '100px';
    await settle();

    expect(el.apply).not.to.have.been.called;
  });

  it('should not keep updating after hiding items', async () => {
    el.apply.resetHistory();
    parent.style.inlineSize = '200px';
    await settle();
    await settle();

    expect(el.apply).to.have.been.calledOnce;
  });

  it('should update when a visible item resizes', async () => {
    el.items[0].style.inlineSize = '150px';
    await settle();

    expect(el.visible).to.deep.equal([true, true, false]);
  });

  it('should combine scheduled updates', async () => {
    el.apply.resetHistory();
    el.controller.schedule();
    el.controller.schedule();

    expect(el.apply).not.to.have.been.called;

    await settle();

    expect(el.apply).to.have.been.calledOnce;
  });

  it('should not apply anything while the host is not rendered', async () => {
    parent.style.display = 'none';
    await settle();

    el.apply.resetHistory();
    el.controller.update();

    expect(el.apply).not.to.have.been.called;
  });

  it('should update when the host is rendered again', async () => {
    parent.style.display = 'none';
    await settle();

    parent.style.inlineSize = '200px';
    parent.style.display = '';
    await settle();

    expect(el.visible).to.deep.equal([true, false, false]);
  });

  it('should not update while disabled', async () => {
    el.enabled = false;
    el.requestUpdate();
    await el.updateComplete;

    el.apply.resetHistory();
    el.controller.update();
    parent.style.inlineSize = '200px';
    await settle();

    expect(el.apply).not.to.have.been.called;
  });

  it('should not update after being disconnected', async () => {
    el.apply.resetHistory();
    el.controller.schedule();
    el.remove();
    await settle();

    expect(el.apply).not.to.have.been.called;
  });

  it('should keep updating after being moved to another parent', async () => {
    const newParent = document.createElement('div');
    newParent.style.inlineSize = '320px';
    parent.after(newParent);
    newParent.append(el);
    await settle();

    newParent.style.inlineSize = '200px';
    await settle();

    expect(el.visible).to.deep.equal([true, false, false]);

    newParent.remove();
  });
});
