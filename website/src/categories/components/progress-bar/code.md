---
title: Progress bar code
tags: code
APIdescription: Component has a range of properties to define the experience in different use cases.
eleventyNavigation:
  parent: Progress bar
  key: ProgressBarCode
---
<style>
#progress-code-example {
  display: flex;
  flex-direction: column;
  gap: 24px;
  inline-size: 60%;
}

.progress-segmented-example {
  inline-size: 60%;
}
</style>

<section class="no-heading">

<div class="ds-example">
<div id="progress-code-example">
  <sl-progress-bar value="60" label="File upload">
    Uploaded 60% of 100%
  </sl-progress-bar>
  <sl-progress-bar value="100" label="File upload" variant="success">
    File uploaded successfully
  </sl-progress-bar>
  <sl-progress-bar value="30" label="File upload" variant="warning">
    File size is too big
  </sl-progress-bar>
  <sl-progress-bar value="100" label="File upload" variant="error">
    Uploaded an invalid file type
  </sl-progress-bar>
  <sl-progress-bar indeterminate label="Generating report">
    Please wait
  </sl-progress-bar>
</div>
</div>

<div class="ds-code">

  ```html
    <sl-progress-bar value="60" label="File upload">
      Uploaded 60% of 100%
    </sl-progress-bar>
    <sl-progress-bar value="100" label="File upload" variant="success">
      File uploaded successfully
    </sl-progress-bar>
    <sl-progress-bar value="30" label="File upload" variant="warning">
      File size is too big
    </sl-progress-bar>
    <sl-progress-bar value="100" label="File upload" variant="error">
      Uploaded an invalid file type
    </sl-progress-bar>
    <sl-progress-bar indeterminate label="Generating report">
      Please wait
    </sl-progress-bar>
  ```

</div>

</section>

<section>

## Segments

By default, `value` is a percentage. Set `max` when the progress is complete at another value. Add `segmented` to show a segment for each unit of `max`, which should be a whole number.

<div class="ds-example">
<div class="progress-segmented-example">
  <sl-progress-bar label="Assignments" max="8" segmented value="3">
    3 of 8 completed
  </sl-progress-bar>
</div>
</div>

<div class="ds-code">

  ```html
    <sl-progress-bar label="Assignments" max="8" segmented value="3">
      3 of 8 completed
    </sl-progress-bar>
  ```

</div>

The progress bar is shown without segments when they would be smaller than 4px, and while it is `indeterminate`. A `value` that is not a whole number fills a part of a segment.

</section>

<ds-install-info link-in-navigation package="progress-bar"></ds-install-info>
{% include "../component-table.njk" %}
