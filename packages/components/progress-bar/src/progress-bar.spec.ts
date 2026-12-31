import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type ProgressBar } from './progress-bar.js';
import './register.js';

// `ariaNotify()` in the shared package passes messages on after a delay
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 200));

describe('sl-progress-bar', () => {
  let el: ProgressBar;
  let progressBar: HTMLDivElement;
  let ariaNotify: SinonSpy<Parameters<Document['ariaNotify']>>;

  beforeEach(async () => {
    ariaNotify = spy(Document.prototype, 'ariaNotify');
    el = await fixture(html`<sl-progress-bar> Downloaded 30% of 100% </sl-progress-bar>`);

    progressBar = el.renderRoot.querySelector('[part="track"]') as HTMLDivElement;
  });

  afterEach(() => ariaNotify.restore());

  it('should have no variant by default', () => {
    expect(el).not.to.have.attribute('variant');
  });

  it('should have no color by default', () => {
    expect(el).not.to.have.attribute('color');
  });

  it('should have no icon by default', () => {
    const icon = el.renderRoot.querySelector('sl-icon') as HTMLElement;

    expect(icon).not.to.exist;
  });

  it('should not have any label by default', () => {
    expect(el).not.to.have.attribute('label');
  });

  it('should have 0 value by default', () => {
    expect(el).not.to.have.attribute('value', '0');
  });

  it('should have determinate progress bar by default', () => {
    expect(progressBar).to.have.attribute('aria-valuenow');
    expect(el).not.to.have.attribute('indeterminate');
  });

  it('should have a progressbar role', () => {
    expect(progressBar).to.have.attribute('role', 'progressbar');
  });

  it('should forward an aria-label to the element with the progressbar role', async () => {
    const labelled = await fixture<ProgressBar>(
      html`<sl-progress-bar aria-label="File upload"></sl-progress-bar>`
    );
    const labelledProgressBar = labelled.renderRoot.querySelector('[role="progressbar"]');

    expect(labelled).not.to.have.attribute('aria-label');
    expect(labelledProgressBar).to.have.attribute('aria-label', 'File upload');
  });

  it('should update and remove a forwarded aria-label', async () => {
    el.setAttribute('aria-label', 'File upload');
    await new Promise(resolve => setTimeout(resolve));

    expect(el).not.to.have.attribute('aria-label');
    expect(progressBar).to.have.attribute('aria-label', 'File upload');

    el.setAttribute('aria-label', 'Preparing download');
    await new Promise(resolve => setTimeout(resolve));

    expect(el).not.to.have.attribute('aria-label');
    expect(progressBar).to.have.attribute('aria-label', 'Preparing download');

    el.removeAttribute('aria-label');

    expect(progressBar).not.to.have.attribute('aria-label');
  });

  it('should have the correct attributes', () => {
    expect(progressBar).to.have.attribute('aria-describedby', 'helper');
    expect(progressBar).to.have.attribute('aria-valuemin', '0');
    expect(progressBar).to.have.attribute('aria-valuemax', '100');
    expect(progressBar).to.have.attribute('aria-valuenow', '0');
  });

  it('should be labelled properly when the label is set', async () => {
    el.label = 'Progress label';
    await el.updateComplete;

    const label = el.renderRoot.querySelector('[part="label"]') as HTMLElement;

    expect(label).to.have.trimmed.text('Progress label');
    expect(progressBar).to.have.attribute('aria-labelledby', 'label');
  });

  it('should have the proper icon when the success variant is set', async () => {
    el.label = 'Progress label';
    el.variant = 'success';
    await el.updateComplete;

    const label = el.renderRoot.querySelector('[part="label"]') as HTMLElement,
      icon = label?.querySelector('sl-icon') as HTMLElement;

    expect(label).to.exist;
    expect(label).to.have.trimmed.text('Progress label');
    expect(icon).to.have.attribute('name', 'circle-check-solid');
  });

  it('should have the proper icon when the warning variant is set', async () => {
    el.label = 'Progress label';
    el.variant = 'warning';
    await el.updateComplete;

    const label = el.renderRoot.querySelector('[part="label"]') as HTMLElement,
      icon = label?.querySelector('sl-icon') as HTMLElement;

    expect(label).to.exist;
    expect(label).to.have.trimmed.text('Progress label');
    expect(icon).to.have.attribute('name', 'triangle-exclamation-solid');
  });

  it('should have the proper icon when the error variant is set', async () => {
    el.label = 'Progress label';
    el.variant = 'error';
    await el.updateComplete;

    const label = el.renderRoot.querySelector('[part="label"]') as HTMLElement,
      icon = label?.querySelector('sl-icon') as HTMLElement;

    expect(label).to.exist;
    expect(label).to.have.trimmed.text('Progress label');
    expect(icon).to.have.attribute('name', 'octagon-xmark-solid');
  });

  it('should have the icon in the helper text part when there is no label', async () => {
    const label = el.renderRoot.querySelector('[part="label"]') as HTMLElement;
    expect(label).not.to.exist;

    el.variant = 'success';
    await el.updateComplete;

    const helper = el.renderRoot.querySelector('[part="helper"]') as HTMLElement,
      helperIcon = helper?.querySelector('sl-icon') as HTMLElement;

    expect(helper).to.exist;
    expect(helperIcon).to.exist;
  });

  it('should announce the current value', async () => {
    // Give the resize observer time to do its thing
    await new Promise(resolve => setTimeout(resolve, 1500));
    el.value = 60;
    el.variant = 'warning';
    await el.updateComplete;
    await waitForAnnouncement();

    expect(ariaNotify.lastCall.args).to.deep.equal(['60%', { priority: 'high' }]);
  });

  describe('max', () => {
    const getFillRatio = (): number =>
      el.renderRoot.querySelector('[part="indicator"]')!.getBoundingClientRect().width /
      progressBar.getBoundingClientRect().width;

    beforeEach(async () => {
      el = await fixture(
        html`<sl-progress-bar max="250" style="inline-size: 200px" value="50"></sl-progress-bar>`
      );
      progressBar = el.renderRoot.querySelector('[role="progressbar"]') as HTMLDivElement;
    });

    it('should expose the value and the maximum', () => {
      expect(progressBar).to.have.attribute('aria-valuemax', '250');
      expect(progressBar).to.have.attribute('aria-valuenow', '50');
      expect(progressBar).not.to.have.attribute('aria-valuetext');
    });

    it('should fill the bar relative to the maximum', () => {
      expect(getFillRatio()).to.be.closeTo(0.2, 0.01);
    });

    it('should announce a rounded percentage', async () => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      el.value = 33;
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify.lastCall.args).to.deep.equal(['13%', { priority: 'high' }]);
    });

    it('should announce completion when the value reaches the maximum', async () => {
      el.value = 250;
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledWith('100%, success');
    });

    it('should not announce completion for a value of 100', async () => {
      el.value = 100;
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).not.to.have.been.calledWith('100%, success');
    });

    it('should limit the value to the maximum', async () => {
      el.value = 300;
      await el.updateComplete;

      expect(progressBar).to.have.attribute('aria-valuenow', '250');
    });

    it('should not go below 0', async () => {
      el.value = -10;
      await el.updateComplete;

      expect(progressBar).to.have.attribute('aria-valuenow', '0');
    });

    [0, -5, NaN, Infinity].forEach(max => {
      it(`should use 100 for an invalid maximum of ${max}`, async () => {
        el.max = max;
        await el.updateComplete;

        expect(progressBar).to.have.attribute('aria-valuemax', '100');
      });
    });
  });

  describe('segmented', () => {
    /** The used width of the gap, by applying it to an element inside the bar. */
    const getGap = (): number => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position: absolute; width: var(--_gap)';
      progressBar.append(probe);

      const { width } = probe.getBoundingClientRect();
      probe.remove();

      return width;
    };

    const getFillWidth = (): number => {
      const fill = el.renderRoot.querySelector<HTMLElement>('[part="indicator"]')!;
      fill.style.transition = 'none';

      return fill.getBoundingClientRect().width;
    };

    beforeEach(async () => {
      el = await fixture(html`
        <sl-progress-bar max="8" segmented style="inline-size: 398px" value="3"></sl-progress-bar>
      `);
      progressBar = el.renderRoot.querySelector('[role="progressbar"]') as HTMLDivElement;
    });

    it('should not be segmented by default', async () => {
      el = await fixture(html`<sl-progress-bar></sl-progress-bar>`);

      expect(el).not.to.have.attribute('segmented');
      expect(el.renderRoot.querySelector('.segmented')).not.to.exist;
    });

    it('should expose the number of items instead of a percentage', () => {
      expect(progressBar).to.have.attribute('aria-valuemax', '8');
      expect(progressBar).to.have.attribute('aria-valuenow', '3');
      expect(progressBar).to.have.attribute('aria-valuetext', '3 of 8');
    });

    it('should have a gap between the segments', () => {
      expect(getGap()).to.equal(2);
      expect(getComputedStyle(progressBar).maskImage).to.contain('repeating-linear-gradient');
    });

    it('should fill whole segments, ending halfway the gap', () => {
      // 8 segments of 48px with a gap of 2px
      expect(getFillWidth()).to.be.closeTo(149, 0.1);
    });

    it('should fill a part of a segment', async () => {
      getFillWidth();
      el.value = 2.5;
      await el.updateComplete;

      expect(getFillWidth()).to.be.closeTo(124, 0.1);
    });

    [
      { value: 0.1, width: 0.4 },
      { value: 0.9, width: 3.6 },
      { value: 2.25, width: 13 }
    ].forEach(({ value, width }) => {
      it(`should not count the gap when filling a part of a small segment for ${value}`, async () => {
        // 8 segments of 4px with a gap of 2px
        el.style.inlineSize = '46px';
        getFillWidth();
        el.value = value;
        await el.updateComplete;

        expect(getFillWidth()).to.be.closeTo(width, 0.05);
      });
    });

    it('should fill a part of the bar when there are no gaps', async () => {
      el.style.inlineSize = '40px';
      getFillWidth();
      el.value = 2.5;
      await el.updateComplete;

      expect(getFillWidth()).to.be.closeTo(12.5, 0.05);
    });

    it('should not fill anything when the value is 0', async () => {
      getFillWidth();
      el.value = 0;
      await el.updateComplete;

      expect(getFillWidth()).to.equal(0);
    });

    it('should fill the bar when the value is the maximum', async () => {
      getFillWidth();
      el.value = 8;
      await el.updateComplete;

      expect(getFillWidth()).to.be.at.least(398);
    });

    it('should keep the segments when they are exactly 4px', () => {
      el.style.inlineSize = '46px';

      expect(getGap()).to.equal(2);
    });

    it('should not have gaps when the segments would be smaller than 4px', () => {
      el.style.inlineSize = '45px';

      expect(getGap()).to.equal(0);
      expect(getFillWidth()).to.be.closeTo((45 * 3) / 8, 0.1);
    });

    it('should have gaps again when there is enough space', () => {
      el.style.inlineSize = '45px';
      expect(getGap()).to.equal(0);

      el.style.inlineSize = '100px';
      expect(getGap()).to.equal(2);
    });

    it('should not be segmented while indeterminate', async () => {
      el.indeterminate = true;
      await el.updateComplete;

      expect(progressBar).not.to.have.class('segmented');
      expect(progressBar).not.to.have.attribute('aria-valuenow');
      expect(progressBar).not.to.have.attribute('aria-valuetext');
    });

    it('should not be segmented when the maximum is not a whole number', async () => {
      el.max = 7.5;
      await el.updateComplete;

      expect(progressBar).not.to.have.class('segmented');
    });

    it('should announce the number of items', async () => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      el.value = 4;
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify.lastCall.args).to.deep.equal(['4 of 8', { priority: 'high' }]);
    });

    it('should announce completion', async () => {
      el.value = 8;
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledWith('8 of 8, success');
    });
  });
});
