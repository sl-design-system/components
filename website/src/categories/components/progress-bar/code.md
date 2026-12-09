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

<ds-install-info link-in-navigation package="progress-bar"></ds-install-info>
<section>

## Background jobs

Compose the bar with a visible operation name, a count of completed work, a message explaining whether the user may leave the page, and a retry action on failure. Keep the job's state in your application; the component displays progress but does not manage the job.

This Angular template assumes `job()` returns an application view model with `state`, `percent`, `processed`, `total` and `message`, and that `retry()` restarts or retries the failed work. Import `ProgressBarComponent`, `InlineMessageComponent` and `ButtonComponent` from their `@sl-design-system/angular/<component>` entry points.

{% raw %}
```html
@if (job(); as current) {
  @if (current.state === 'running') {
    <sl-progress-bar
      label="Reviewing projects"
      [indeterminate]="current.total === null"
      [value]="current.percent ?? 0"
    ></sl-progress-bar>
    <p>{{ current.processed }} projects reviewed</p>
    <sl-inline-message variant="info" [indismissible]="true">
      This job runs in the background. You can leave this page and return for the results.
    </sl-inline-message>
  } @else if (current.state === 'failed') {
    <sl-inline-message variant="danger" [indismissible]="true">
      {{ current.message }}
    </sl-inline-message>
    <sl-button type="button" (click)="retry()">Retry review</sl-button>
  } @else if (current.state === 'completed') {
    <sl-progress-bar label="Review complete" variant="success" [value]="100"></sl-progress-bar>
    <p role="status">All projects have been reviewed.</p>
  }
}
```
{% endraw %}

Use an indeterminate bar when total work is unknown. A failed operation is not successful completion at 100%; communicate failure explicitly and keep retry available. Avoid announcing every percentage change through an assertive live region. Reserve status announcements for useful milestones such as completion or failure, and retain an accessible label on the bar.

</section>

{% include "../component-table.njk" %}
