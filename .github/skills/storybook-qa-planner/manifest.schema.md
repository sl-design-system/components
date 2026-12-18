# QA manifest (`qa-manifest.json`)

The planner writes this next to its Markdown plan. `scripts/generate-spec.mjs` turns the tests that have an `automation` list into a Playwright spec; everything else stays a manual check.

```json
{
  "version": 1,
  "pr": 3907,
  "baseUrl": "https://3907.d12llnftm5436p.amplifyapp.com",
  "tests": [
    {
      "id": "NOTIF-1",
      "priority": "P0",
      "storybook": "Web Components",
      "storyId": "feedback-status-notification--basic",
      "storyVerified": true,
      "scenario": "Dismiss button has an accessible name",
      "steps": "Open story; inspect the dismiss button",
      "expected": "Button named 'Dismiss notification' is visible",
      "method": "Playwright",
      "basis": "observed",
      "automation": [
        { "expect": "visible", "target": { "role": "button", "name": "Dismiss notification" } },
        { "expect": "axe" }
      ]
    }
  ]
}
```

Fields: `storybook` is `"Web Components"` or `"Angular"`. `storyVerified` is true only when the ID was found in `discover-stories.mjs` output. `method`/`basis` as in the plan table. Omit `automation` (or leave it empty) for manual-only tests.

## Automation items

Actions (`do`): `press` (`key`, optional `times`), `click`, `hover`, `focus` (all need `target`), `type` (`text`, optional `target`), `wait` (`ms`, avoid unless needed).

Expectations (`expect`): `visible`, `hidden`, `focused`, `attribute` (`name`, `value`), `text` (`value`), `count` (`value`), `axe` (optional `tags`, optional `target: { css }` to scope).

Targets: `{ "role", "name", "exact"? }`, `{ "label" }`, `{ "text" }` or `{ "css" }`. CSS selectors pierce open shadow roots. Add `"nth": 0` to a target that matches several elements (for example one text field per grid row) to pick one; without it Playwright fails on ambiguous matches.

Use only what the story and component source show. If a step cannot be expressed with these, leave `automation` out and keep it manual.
