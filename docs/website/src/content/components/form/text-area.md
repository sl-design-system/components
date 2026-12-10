---
title: Text area
description: A field for entering multiple lines of text.
layout: component
eleventyNavigation:
  key: Text area
  parent: Form
---

`<sl-text-area>` lets the user enter multiple lines of text, such as a comment or a description.

```html {.example .show-source}
<sl-form-field label="Comments">
  <sl-text-area placeholder="Type something here"></sl-text-area>
</sl-form-field>
```

## Usage

`<sl-text-area>` is a multi-line text input for longer, free-form content of variable length, such
as comments, descriptions or notes. Use it when a line break is a valid part of the content.

For short, single-line input, such as a username or a title, use a
[text field](/components/form/text-field) instead.

Wrap it in an [`<sl-form-field>`](/components/form/form-field) to add a label, hint and validation
messages.

By default, users can drag the bottom edge to make the text area taller. The `rows` attribute sets
its height when it first appears (3 rows by default).

### Anatomy

<doc-component-anatomy>
  <sl-text-area show-count="200" value="Painting, drawing, dance, photography and cycling." aria-label="Hobbies" style="inline-size: 320px"></sl-text-area>
  <doc-component-anatomy-item selector="textarea" heading="Input">
    The text users type, or the placeholder while it is empty.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".field" heading="Container">
    Gives the field its border and background; drag its bottom edge to resize it.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".count" heading="Character count" optional>
    Shows how many characters are left before the limit.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Rows

Use the `rows` attribute to set the initial visible height. With the default resizing, this is also
the minimum height.

```html {.example .show-source}
<sl-form-field label="Description">
  <sl-text-area rows="5" placeholder="Five rows tall"></sl-text-area>
</sl-form-field>
```

### Resize

The `resize` attribute controls how the text area can change its height:

vertical
: The default; users can drag the bottom edge to make the field taller.

auto
: The field grows with its content.

none
: The height stays fixed.

```html {.example .show-source .vertical}
<sl-text-area resize="none" placeholder="Not resizable" aria-label="Not resizable"></sl-text-area>
<sl-text-area resize="auto" placeholder="Grows as you type" aria-label="Grows as you type"></sl-text-area>
```

### Character count

Use `show-count` to set a soft character limit. A counter below the field shows how many characters
are left, and updates as users type or paste. When 10% of the limit is left, it turns to a caution
style. Users can type beyond the limit; the counter then shows how many characters to remove and
marks the text area as invalid.

Screen readers hear the count when they focus the field, and again only when the counter changes
state; see [Accessibility](#accessibility).

```html {.example .show-source}
<sl-form-field label="Bio">
  <sl-text-area show-count="100"></sl-text-area>
</sl-form-field>
```

::: info
Do not combine `show-count` with `maxlength`: `maxlength` blocks typing at the limit, so users
cannot paste and then edit their text down.
:::

### Length limits

Use `minlength` and `maxlength` to constrain the amount of text. Use them with care: a minimum length
can feel like an arbitrary constraint, and combining a minimum with a maximum makes users fiddle
with their text to meet both instead of focusing on what they write.

```html {.example .show-source}
<sl-form-field label="Bio" hint="Maximum 100 characters">
  <sl-text-area maxlength="100"></sl-text-area>
</sl-form-field>
```

### Required

Add `required` so the field must be filled in. Inside an `<sl-form>`, the error message appears when
validation runs.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Motivation">
    <sl-text-area required></sl-text-area>
  </sl-form-field>
</sl-form>
```

### Disabled and readonly

Use `disabled` when the field is unavailable, and `readonly` when users can see and focus the text
but not change it.

```html {.example .show-source .vertical}
<sl-text-area value="Disabled" disabled aria-label="Disabled"></sl-text-area>
<sl-text-area value="Read only" readonly aria-label="Read only"></sl-text-area>
```

### Size

Use the `size` attribute to change the size: `md` (default) or `lg`.

```html {.example .show-source}
<sl-text-area size="lg" placeholder="Large" aria-label="Large"></sl-text-area>
```

## Accessibility

The text area renders a native `<textarea>`, so screen readers announce it as a multi-line text
field with its content. It copies `aria-label`, `aria-labelledby`, `aria-describedby`,
`aria-required` and `aria-disabled` from `<sl-text-area>` to the textarea, and marks it as invalid
when validation fails. Enter adds a new line; it does not submit the form.

Give every text area an accessible name. Inside an `<sl-form-field>`, the label does this for you,
and the hint and error message are linked as its description; see
[form field accessibility](/components/form/form-field/#accessibility). Without a visible label, set
`aria-label`, or `aria-labelledby` with the id of a visible heading or text:

```html
<sl-text-area aria-label="Comments"></sl-text-area>
```

With `show-count`, the character count is added to the description, so screen readers read it when
users focus the field. While users type, the count is only announced when it moves between its
normal, caution and over-limit states, so they are not interrupted on every keystroke.

- A placeholder is not a label: it disappears as soon as users type. Put instructions in the hint
  instead.
- Dragging the bottom edge to resize only works with a pointer. When users are likely to write a
  lot, consider `resize="auto"`, so the field grows with its content for everyone.
- Use `disabled` when the field cannot be used: it is dimmed, skipped by Tab and announced as
  unavailable. `aria-disabled="true"` only announces the state and keeps the field focusable, so you
  have to block changes yourself. Prefer `readonly` when users should still be able to focus and
  read the text.
