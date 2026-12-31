---
title: Svelte
description: Bind SL Design System controls to Svelte state and show form validation feedback.
layout: categories/getting-started.njk
eleventyNavigation:
  parent: Support
  key: Svelte
---

<section>

## Set up Svelte

These examples use Svelte 5. Install the SLDS components, the Sanoma Learning theme, and the polyfills used in the setup below. [Theme setup](/categories/getting-started/developers/#setup-a-theme) · [Polyfill setup](/categories/getting-started/developers/#add-polyfills)

```sh
npm install lit @sl-design-system/announcer @sl-design-system/button \
  @sl-design-system/form @sl-design-system/inline-message @sl-design-system/select \
  @sl-design-system/text-field @sl-design-system/sanoma-learning \
  @webcomponents/scoped-custom-element-registry invokers-polyfill
```

Save this setup as `slds.js` and import it from your browser entry point before mounting the app. The select registration also registers `<sl-option>`.

```js
import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
import 'invokers-polyfill';
import '@sl-design-system/sanoma-learning/theme.css';
import { setup } from '@sl-design-system/sanoma-learning';
import '@sl-design-system/announcer/register.js';
import '@sl-design-system/button/register.js';
import '@sl-design-system/form/register.js';
import '@sl-design-system/inline-message/register.js';
import '@sl-design-system/select/register.js';
import '@sl-design-system/text-field/register.js';

setup();
```

In SvelteKit, load `slds.js` through a browser-only import, for example with `import('./slds.js')` inside `onMount`. Render the form after the import resolves so the custom elements are registered when Svelte sets their properties. [Svelte lifecycle hooks](https://svelte.dev/docs/svelte/lifecycle-hooks#onMount)

</section>

<section>

## Bind values and submit a form

Pass state through `value` and listen to `sl-change` with `onsl-change`. The event's `detail` contains the new value. Use `bind:this` to access `<sl-form>` and call `reportValidity()` on submit. The native `<form novalidate>` delivers the submit event while SLDS displays validation feedback for all fields.

Save this example as `ProjectForm.svelte`. Pass an async `saveProject` function from the parent that rejects if the save fails.

```html
<script>
  let { saveProject } = $props();
  let fields = $state();
  let projectName = $state('');
  let visibility = $state('');
  let saving = $state(false);
  let saveError = $state('');

  function updateProjectName(event) {
    projectName = event.detail ?? '';
    event.currentTarget.setCustomValidity(
      projectName && projectName.trim().length < 3 ? 'Enter at least 3 characters.' : ''
    );
  }

  async function submit(event) {
    event.preventDefault();

    if (saving || !fields.reportValidity()) {
      return;
    }

    saving = true;
    saveError = '';

    try {
      await saveProject({ name: projectName.trim(), visibility });
    } catch {
      saveError = 'The project could not be saved. Try again.';
    } finally {
      saving = false;
    }
  }
</script>

<form novalidate onsubmit={submit}>
  <sl-form bind:this={fields} validate-on-blur>
    {#if saveError}
      <sl-inline-message variant="danger" indismissible>{saveError}</sl-inline-message>
    {/if}

    <sl-form-field label="Project name">
      <sl-text-field required value={projectName} onsl-change={updateProjectName}></sl-text-field>
    </sl-form-field>

    <sl-form-field label="Visibility">
      <sl-select required value={visibility} onsl-change={(event) => (visibility = event.detail ?? '')}>
        <sl-option value="private">Private</sl-option>
        <sl-option value="team">Team</sl-option>
      </sl-select>
    </sl-form-field>

    <sl-button type="submit" variant="primary" disabled={saving}>Save project</sl-button>
  </sl-form>
</form>
```

See [Svelte event attributes](https://svelte.dev/docs/svelte/basic-markup#Events) and [`bind:this`](https://svelte.dev/docs/svelte/bind#bind:this) for the template syntax.

</section>

<section>

## Validation and error feedback

Use `<sl-form-field>` to associate each label and error with its control. The `required` attribute handles empty values, and `setCustomValidity()` supplies the project name error. Pass an empty string to clear the custom error once the value is corrected.

With `validate-on-blur`, a field shows validation feedback when the user leaves it. Tabbing through an untouched empty required field keeps it quiet until submit. Once a field has reported its validity, its feedback updates as the value changes. [SLDS validation triggers by control](/categories/components/form/code/#validate-on-blur)

The example displays a failed save in `<sl-inline-message>` and keeps the user's entries available for retry. Include one `<sl-announcer>` in the app shell for screen reader announcements. If you provide an error summary that repeats field messages, set `announce-errors="false"` on `<sl-form>` to avoid duplicate announcements. [SLDS form accessibility](/categories/components/form/accessibility/)

</section>
