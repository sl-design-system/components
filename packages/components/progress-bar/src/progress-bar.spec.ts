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

    progressBar = el.renderRoot.querySelector('div.container') as HTMLDivElement;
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

    const label = el.renderRoot.querySelector('div.label') as HTMLElement;

    expect(label).to.have.trimmed.text('Progress label');
    expect(progressBar).to.have.attribute('aria-labelledby', 'label');
  });

  it('should have the proper icon when the success variant is set', async () => {
    el.label = 'Progress label';
    el.variant = 'success';
    await el.updateComplete;

    const label = el.renderRoot.querySelector('div.label') as HTMLElement,
      icon = label?.querySelector('sl-icon') as HTMLElement;

    expect(label).to.exist;
    expect(label).to.have.trimmed.text('Progress label');
    expect(icon).to.have.attribute('name', 'circle-check-solid');
  });

  it('should have the proper icon when the warning variant is set', async () => {
    el.label = 'Progress label';
    el.variant = 'warning';
    await el.updateComplete;

    const label = el.renderRoot.querySelector('div.label') as HTMLElement,
      icon = label?.querySelector('sl-icon') as HTMLElement;

    expect(label).to.exist;
    expect(label).to.have.trimmed.text('Progress label');
    expect(icon).to.have.attribute('name', 'triangle-exclamation-solid');
  });

  it('should have the proper icon when the error variant is set', async () => {
    el.label = 'Progress label';
    el.variant = 'error';
    await el.updateComplete;

    const label = el.renderRoot.querySelector('div.label') as HTMLElement,
      icon = label?.querySelector('sl-icon') as HTMLElement;

    expect(label).to.exist;
    expect(label).to.have.trimmed.text('Progress label');
    expect(icon).to.have.attribute('name', 'octagon-xmark-solid');
  });

  it('should have the icon in the helper text part when there is no label', async () => {
    const label = el.renderRoot.querySelector('div.label') as HTMLElement;
    expect(label).not.to.exist;

    el.variant = 'success';
    await el.updateComplete;

    const helper = el.renderRoot.querySelector('div.helper') as HTMLElement,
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
});
