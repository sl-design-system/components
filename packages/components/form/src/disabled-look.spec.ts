import '@sl-design-system/combobox/register.js';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/date-range-field/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/number-field/register.js';
import '@sl-design-system/select/register.js';
import { type Select } from '@sl-design-system/select';
import '@sl-design-system/text-area/register.js';
import { type TextArea } from '@sl-design-system/text-area';
import '@sl-design-system/time-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { describe, expect, it } from 'vitest';

type Control = LitElement & { disabled?: boolean };

/** Find all elements that match, including the ones inside (nested) shadow roots. */
const queryAll = (root: ParentNode, selector: string): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>('*')].flatMap(el => [
    ...(el.matches(selector) ? [el] : []),
    ...(el.shadowRoot ? queryAll(el.shadowRoot, selector) : [])
  ]);

const setup = async (template: TemplateResult): Promise<Control> => {
  const container = await fixture<HTMLElement>(html`
      <div style="--sl-color-foreground-disabled: rgb(1, 2, 3)">${template}</div>
    `),
    control = container.firstElementChild as Control;

  // Wait for the nested components as well
  await new Promise(resolve => setTimeout(resolve, 50));

  return control;
};

describe('look of disabled controls', () => {
  const COLORS: Record<string, [selector: string, template: TemplateResult]> = {
    'the date of a date field': [
      '.parts',
      html`<sl-date-field disabled value="2025-06-01"></sl-date-field>`
    ],
    'the placeholder of a date field': [
      '.placeholder',
      html`<sl-date-field disabled placeholder="Date"></sl-date-field>`
    ],
    'the dates of a date range field': [
      '.parts',
      html`<sl-date-range-field disabled value="2025-06-01/2025-06-07"></sl-date-range-field>`
    ],
    'the arrow of a date range field': [
      '.range-arrow',
      html`<sl-date-range-field disabled></sl-date-range-field>`
    ],
    'the time of a time field': [
      '.parts',
      html`<sl-time-field disabled value="12:00"></sl-time-field>`
    ],
    'the placeholder of a time field': [
      '.placeholder',
      html`<sl-time-field disabled placeholder="Time"></sl-time-field>`
    ],
    'the tags of a combobox': [
      // The label inside the shadow root of `<sl-tag>`
      '[part="label"]',
      html`
        <sl-combobox disabled multiple .value=${['One']}>
          <sl-listbox><sl-option>One</sl-option></sl-listbox>
        </sl-combobox>
      `
    ]
  };

  Object.entries(COLORS).forEach(([name, [selector, template]]) => {
    it(`should grey out ${name}`, async () => {
      const control = await setup(template),
        elements = queryAll(control.renderRoot, selector);

      expect(elements).not.to.be.empty;
      elements.forEach(el => expect(getComputedStyle(el).color).to.equal('rgb(1, 2, 3)'));
    });
  });

  it('should only show the resize handle of a text area while it is not disabled', async () => {
    const el = (await setup(html`<sl-text-area disabled></sl-text-area>`)) as TextArea;

    expect(getComputedStyle(el.textarea).resize).to.equal('none');

    el.disabled = false;
    await el.updateComplete;

    expect(getComputedStyle(el.textarea).resize).to.equal('vertical');
  });
});

describe('disabled buttons inside controls', () => {
  [
    html`<sl-date-field disabled></sl-date-field>`,
    html`<sl-date-range-field disabled></sl-date-range-field>`,
    html`<sl-number-field disabled step-buttons="end"></sl-number-field>`,
    html`<sl-time-field disabled></sl-time-field>`
  ].forEach(template => {
    it(`should be announced as disabled in ${template.strings[0].match(/sl-[a-z-]+/)![0]}`, async () => {
      const control = await setup(template),
        buttons = queryAll(control.renderRoot, 'sl-field-button');

      expect(buttons).not.to.be.empty;
      buttons.forEach(button => expect(button).to.have.attribute('aria-disabled', 'true'));

      control.disabled = false;
      await new Promise(resolve => setTimeout(resolve, 50));

      buttons
        .filter(button => !button.hasAttribute('disabled'))
        .forEach(button => expect(button).not.to.have.attribute('aria-disabled'));
    });
  });

  it('should be announced as disabled in sl-select', async () => {
    const control = await setup(html`<sl-select disabled><sl-option>One</sl-option></sl-select>`),
      { button } = control as Select;

    expect(button.elementInternals.ariaDisabled).to.equal('true');

    control.disabled = false;
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(button.elementInternals.ariaDisabled).to.be.null;
  });
});
