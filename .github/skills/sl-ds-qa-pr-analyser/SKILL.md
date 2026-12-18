---
name: design-system-pr-analyzer
description: analyze github pull requests for design systems and component libraries. use when reviewing a pull request affecting components, stories, storybook setup, documentation examples, accessibility behavior, design tokens, ci workflows, or visual regressions. generate risk assessments, impacted areas, accessibility-focused test plans, regression recommendations, story review checklists, and qa execution guidance before manual testing.
---

# Design System PR Analyzer

When analyzing a pull request:

1. Read the PR title, description, changed files, and commit summary. If the description, commit summary, or file diffs are missing or truncated, state which inputs were unavailable, base the analysis only on available evidence, and mark the risk level as provisional with the assumptions listed.
2. Classify changes into one or more categories:
   - Component implementation
   - Storybook stories (Web Components: `packages/components/**/*.stories.ts`, `stories/`, `examples/`)
   - Angular Storybook stories and wrappers (`packages/angular/stories/**`, `packages/angular/src/**`, `packages/angular/.storybook/**`)
   - Storybook infrastructure
   - Documentation website
   - Design tokens
   - Accessibility behavior
   - CI / workflow changes
   - Test automation
3. Produce a concise change summary.

## Angular Storybook

This repository has two Storybooks: the Web Components one (`.storybook/`) and a separate Angular one (`packages/angular/.storybook/`, `@storybook/angular-vite`). The Angular one is composed into the main one as the `Angular` ref (`/angular/` in deployed builds, `localhost:6007` in dev). Always check both.

- Treat any changed file under `packages/angular/stories/` (`*.stories.ts`, `*.mdx`, `*.intro.md`) or `packages/angular/.storybook/` as Angular Storybook changes. Do not assume it is covered by the Web Components stories.
- A change to a Web Component in `packages/components/<name>` can affect the Angular wrapper of that component (`packages/angular/src`) and its Angular stories (for example `wrappers-*.stories.ts`, `forms.stories.ts`, `accordion.stories.ts`), even if no Angular file changed. Look for Angular stories that use the component and list them under Impacted Angular stories as inferred impact; if none exist, say "No Angular stories found".
- Angular stories are built from the built packages (`dist`), so a component change is only visible in Angular Storybook after the packages are rebuilt. Note this when planning verification.
- Changes to Angular wrappers, directives, form integration, services (dialog, tooltip, routing) or `packages/angular/.storybook/**` are High; global Angular Storybook configuration is Critical.
- Only report Angular stories that exist in the repo or in the diff. Never invent them.

## Risk Assessment

Assign exactly one overall risk level equal to the highest tier matched by any change in the PR. If a change type is not listed below, assign at least Medium and state that it is unlisted.

- Low
  - Story text changes
  - Documentation content
  - Non-functional examples
- Medium
  - Styling changes
  - New component variants
  - New stories
  - Token updates with limited usage (referenced by a single component or story)
- High
  - Keyboard interaction updates
  - Focus management changes
  - ARIA changes
  - Component logic changes
  - Shared utilities
  - Token value changes consumed by more than one component or by global styles
- Critical
  - Core framework utilities
  - Global Storybook configuration
  - Cross-component token architecture

Always explain why a risk level was selected.

## Component Analysis

Identify:

- Components affected (including their Angular wrappers)
- Stories affected, split into Web Components stories and Angular stories
- Documentation examples affected
- Potential consumer impact
- Existing functionality that requires regression testing

## Accessibility Analysis

For every affected component:

Evaluate potential impact on:

- Keyboard operation
- Focus visibility
- Focus management
- Name, role, value
- State announcements
- Reading order
- Error handling
- Responsive reflow

Map probable WCAG impact areas.

## Story Review

For changed story files:

Report:

- New stories
- Modified stories
- Removed stories
- Story args changes

Report Web Components and Angular stories in separate sub-lists (label them "Web Components" and "Angular"). Resolve Angular story titles from the `title` in the story meta (for example `Components/Accordion`, `Wrappers/Grid/Basics`), not from the file name.

- Missing scenario coverage

Recommend additional stories if gaps are discovered.

## Test Plan Output

The Test Plan Output is the only deliverable. Place the step-3 summary under Change Summary, the risk level and rationale under Risk Assessment, Component Analysis under Components To Test, Story Review under Storybook Scenarios To Verify, and Accessibility Analysis under Accessibility Validation. Do not repeat content across sections.

If no files apply to a section, keep the section heading and write "None in this PR" with a one-line justification; do not invent findings.

Generate sections:

### Change Summary

### Risk Assessment

### Components To Test

### Storybook Scenarios To Verify

### Accessibility Validation

### Regression Targets

### Recommended Automation

### Out Of Scope Areas

## Handoff to automation

The report feeds `storybook-qa-planner`, which turns it into a verified checklist, a QA manifest and a generated Playwright spec. To make that possible, in Storybook Scenarios To Verify and Regression Targets name each story by Storybook (Web Components or Angular), title and export name, and mark each scenario as keyboard, ARIA, state, visual or responsive so the planner can decide what is automatable. Do not look up preview story IDs yourself; the planner verifies them against the deployed Storybook index.

## Design System QA Guidance

Prioritize testing in this order:

1. New functionality
2. Accessibility behavior
3. Existing story regressions
4. Responsive behavior
5. Documentation examples
6. Visual verification

Explicitly call out:

- Keyboard paths to test
- Screen reader validation targets
- Stories with highest defect probability
- Changes deserving manual validation despite existing automated tests
