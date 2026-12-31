---
title: Vue
description: Bind SL Design System controls to Vue state and show form validation feedback.
layout: categories/getting-started.njk
eleventyNavigation:
  parent: Support
  key: Vue
---

<section>

## Set up Vue

These examples use Vue 3 with Vite. Install the SLDS components, the Sanoma Learning theme, and the polyfills used in the setup below. [Theme setup](/categories/getting-started/developers/#setup-a-theme) · [Polyfill setup](/categories/getting-started/developers/#add-polyfills)

```sh
npm install lit @sl-design-system/announcer @sl-design-system/button \
  @sl-design-system/form @sl-design-system/inline-message @sl-design-system/select \
  @sl-design-system/text-field @sl-design-system/sanoma-learning \
  @webcomponents/scoped-custom-element-registry invokers-polyfill
```

Configure the Vue plugin in `vite.config.js` so the template compiler treats `sl-*` tags as custom elements. [Vue and Web Components](https://vuejs.org/guide/extras/web-components.html#skipping-component-resolution)

```js
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('sl-')
        }
      }
    })
  ]
});
```

Save this setup as `slds.js` and import it from your browser entry point before calling `app.mount()`. If your app uses server-side rendering, load this module only in the browser. The select registration also registers `<sl-option>`.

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

</section>

<section>

## Bind values and submit a form

Bind `value` as a DOM property with `:value.prop` and update your state from `$event.detail` on `@sl-change`. Use `:required.prop="true"` to pass a boolean to the control. Use a template ref to access `<sl-form>` and call `reportValidity()` on submit. The native `<form novalidate>` delivers the submit event while SLDS displays validation feedback for all fields.

Save this example as `ProjectForm.vue`. Pass an async `saveProject` function from the parent that rejects if the save fails.

{% raw %}
```html
<script setup>
import { ref } from 'vue';

const props = defineProps({
  saveProject: { type: Function, required: true }
});

const fields = ref(null);
const projectName = ref('');
const visibility = ref('');
const saving = ref(false);
const saveError = ref('');

function updateProjectName(event) {
  projectName.value = event.detail ?? '';
  event.currentTarget.setCustomValidity(
    projectName.value && projectName.value.trim().length < 3 ? 'Enter at least 3 characters.' : ''
  );
}

async function submit() {
  if (saving.value || !fields.value.reportValidity()) {
    return;
  }

  saving.value = true;
  saveError.value = '';

  try {
    await props.saveProject({ name: projectName.value.trim(), visibility: visibility.value });
  } catch {
    saveError.value = 'The project could not be saved. Try again.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <sl-form ref="fields" validate-on-blur>
      <sl-inline-message v-if="saveError" variant="danger" :indismissible.prop="true">
        {{ saveError }}
      </sl-inline-message>

      <sl-form-field label="Project name">
        <sl-text-field
          :required.prop="true"
          :value.prop="projectName"
          @sl-change="updateProjectName"
        ></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Visibility">
        <sl-select
          :required.prop="true"
          :value.prop="visibility"
          @sl-change="visibility = $event.detail ?? ''"
        >
          <sl-option value="private">Private</sl-option>
          <sl-option value="team">Team</sl-option>
        </sl-select>
      </sl-form-field>

      <sl-button type="submit" variant="primary" :disabled.prop="saving">Save project</sl-button>
    </sl-form>
  </form>
</template>
```
{% endraw %}

See [Vue template refs](https://vuejs.org/guide/essentials/template-refs.html) and [property bindings for custom elements](https://vuejs.org/guide/extras/web-components.html#passing-dom-properties) for the template syntax.

</section>

<section>

## Validation and error feedback

Use `<sl-form-field>` to associate each label and error with its control. The `required` property handles empty values, and `setCustomValidity()` supplies the project name error. Pass an empty string to clear the custom error once the value is corrected.

With `validate-on-blur`, a field shows validation feedback when the user leaves it. Tabbing through an untouched empty required field keeps it quiet until submit. Once a field has reported its validity, its feedback updates as the value changes. [SLDS validation triggers by control](/categories/components/form/code/#validate-on-blur)

The example displays a failed save in `<sl-inline-message>` and keeps the user's entries available for retry. Include one `<sl-announcer>` in the app shell for screen reader announcements. If you provide an error summary that repeats field messages, set `announce-errors="false"` on `<sl-form>` to avoid duplicate announcements. [SLDS form accessibility](/categories/components/form/accessibility/)

</section>
