import { type ButtonFill } from '@sl-design-system/button';

type PropagatedState = {
  fill?: ButtonFill;
  inverted?: true; // toolbar propagated the `inverted` boolean attribute (dividers / groups / toggle-buttons / toggle-groups)
  variant?: true; // toolbar propagated `variant="inverted"` (buttons / menu-buttons)
};

const propagatedState = new WeakMap<Element, PropagatedState>();

/**
 * Propagate `fill`, `variant` and `inverted` attributes to child buttons, menu-buttons,
 * toggle-buttons, toggle-groups, tool-bar-dividers and tool-bar-groups inside the given elements.
 */
export function updateChildAttributes(
  elements: Element[],
  fill?: ButtonFill,
  inverted?: boolean
): void {
  for (const el of elements) {
    updateButtonFillAndVariant(el, fill, inverted);
    updateToggleButtonFill(el, fill);
    updateInverted(el, inverted);
  }
}

/** Propagates toolbar fill and inverted state to child buttons and menu-buttons. */
function updateButtonFillAndVariant(el: Element, fill?: ButtonFill, inverted?: boolean): void {
  for (const btn of getTargets(el, ['SL-BUTTON', 'SL-MENU-BUTTON'], 'sl-button, sl-menu-button')) {
    const state = getState(btn);

    syncFill(btn, state, fill);
    syncVariant(btn, state, inverted);
    saveState(btn, state);
  }
}

/**
 * Propagates toolbar fill to child toggle-buttons, except for `link` which they don't support. The
 * buttons in a toggle-group are left out, since the group manages their fill.
 */
function updateToggleButtonFill(el: Element, fill?: ButtonFill): void {
  for (const btn of getTargets(el, ['SL-TOGGLE-BUTTON'], 'sl-toggle-button')) {
    if (btn.closest('sl-toggle-group')) {
      continue;
    }

    const state = getState(btn);

    syncFill(btn, state, fill === 'link' ? undefined : fill);
    saveState(btn, state);
  }
}

/**
 * Propagates the inverted state to child tool-bar dividers, groups, toggle-buttons and
 * toggle-groups. The buttons in a toggle-group are left out, since the group inverts them itself.
 */
function updateInverted(el: Element, inverted?: boolean): void {
  for (const target of getTargets(
    el,
    ['SL-TOGGLE-BUTTON', 'SL-TOGGLE-GROUP', 'SL-TOOL-BAR-DIVIDER', 'SL-TOOL-BAR-GROUP'],
    'sl-toggle-button, sl-toggle-group, sl-tool-bar-divider, sl-tool-bar-group'
  )) {
    if (target.parentElement?.closest('sl-toggle-group')) {
      continue;
    }

    const state = getState(target);

    syncInverted(target, state, inverted);
    saveState(target, state);
  }
}

/** Synchronizes a propagated `fill` attribute while preserving explicit consumer overrides. */
function syncFill(btn: Element, state: PropagatedState, fill?: ButtonFill): void {
  if (state.fill !== undefined) {
    clearPropagatedIfChanged(btn, state, 'fill', state.fill);
  }

  if (fill && (!btn.hasAttribute('fill') || state.fill !== undefined)) {
    btn.setAttribute('fill', fill);
    state.fill = fill;
  } else if (!fill && state.fill !== undefined) {
    btn.removeAttribute('fill');
    delete state.fill;
  }
}

/** Sets `variant="inverted"` unless the consumer already changed it. */
function syncVariant(btn: Element, state: PropagatedState, inverted?: boolean): void {
  clearPropagatedIfChanged(btn, state, 'variant', 'inverted');

  if (inverted && (!btn.hasAttribute('variant') || state.variant)) {
    btn.setAttribute('variant', 'inverted');
    state.variant = true;
  } else if (!inverted && state.variant) {
    btn.removeAttribute('variant');
    delete state.variant;
  }
}

/** Sets the `inverted` attribute unless the consumer already changed it. */
function syncInverted(el: Element, state: PropagatedState, inverted?: boolean): void {
  clearPropagatedIfChanged(el, state, 'inverted', '');

  if (inverted && (!el.hasAttribute('inverted') || state.inverted)) {
    el.setAttribute('inverted', '');
    state.inverted = true;
  } else if (!inverted && state.inverted) {
    el.removeAttribute('inverted');
    delete state.inverted;
  }
}

/** Returns the element itself, if it matches, and any matching child elements. */
function getTargets(el: Element, tagNames: string[], selector: string): Element[] {
  return [
    ...(tagNames.includes(el.tagName) ? [el] : []),
    ...Array.from(el.querySelectorAll(selector))
  ];
}

/** Gets the tracked propagated state for an element, or an empty state when none exists. */
function getState(el: Element): PropagatedState {
  return propagatedState.get(el) ?? {};
}

/** Clears tracked propagated state when the current DOM attribute no longer matches it. */
function clearPropagatedIfChanged(
  el: Element,
  state: PropagatedState,
  key: keyof PropagatedState,
  expectedValue: string
): void {
  if (state[key] !== undefined && el.getAttribute(String(key)) !== expectedValue) {
    delete state[key];
  }
}

/** Persists `state` back into the WeakMap, or removes the entry when state is empty. */
function saveState(el: Element, state: PropagatedState): void {
  if (Object.keys(state).length > 0) {
    propagatedState.set(el, state);
  } else {
    propagatedState.delete(el);
  }
}
