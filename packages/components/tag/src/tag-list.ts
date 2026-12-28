import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { RovingTabindexController } from '@sl-design-system/shared';
import {
  OverflowController,
  type OverflowState
} from '@sl-design-system/shared/controllers/overflow.js';
import { Tooltip } from '@sl-design-system/tooltip';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './tag-list.css' with { type: 'css' };
import { type SlRemoveEvent, Tag, type TagSize, type TagVariant } from './tag.js';

const SUBPIXEL_BUFFER_PX = 0.5;

declare global {
  interface HTMLElementTagNameMap {
    'sl-tag-list': TagList;
  }
}

/**
 * A tag list component that can contain tags.
 *
 * ```html
 * <sl-tag-list>
 *   <sl-tag>First tag</sl-tag>
 *   <sl-tag>Second tag</sl-tag>
 *   ...
 * </sl-tag-list>
 * ```
 *
 * @slot default - The place for tags.
 */
@localized()
export class TagList extends ScopedElementsMixin(LitElement) {
  constructor() {
    super();

    // Default to unresolved so stacked lists stay hidden until first stable
    // visibility calculation completes.
    this.removeAttribute('data-visibility-resolved');
  }

  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-tag': Tag,
      'sl-tooltip': Tooltip
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Tracks whether the first visibility resolution already happened. */
  #hasResolvedInitialVisibility = false;

  /** Whether the roving tabindex controller is currently listening for keyboard navigation. */
  #rovingTabindexManaged = true;

  /** Original disabled state of tags temporarily disabled through the tag list. */
  #tagDisabledState = new WeakMap<Tag, boolean | undefined>();

  /** Original max-inline-size of tags temporarily constrained through stacked overflow. */
  #tagMaxInlineSizeState = new WeakMap<Tag, string>();

  /** Number of completed passes before the initial visibility is considered stable. */
  #initialVisibilityPasses = 0;

  /**
   * Stacked lists stay hidden until the first visibility calculation settles. These helpers keep
   * that initial render stable.
   */
  #isStackedActive(): boolean {
    return this.stacked || this.hasAttribute('stacked');
  }

  /** Expose stacked tag list only after initial visibility has been resolved. */
  #syncInitialVisibilityState(): void {
    this.toggleAttribute(
      'data-visibility-resolved',
      !this.#isStackedActive() || this.#hasResolvedInitialVisibility
    );
  }

  /** Restart the initial visibility flow whenever stacked mode needs a fresh layout pass. */
  #resetInitialVisibilityState(): void {
    this.#hasResolvedInitialVisibility = false;
    this.#initialVisibilityPasses = 0;
    this.#syncInitialVisibilityState();
  }

  /** Determines which tags fit, and replaces the others with a counter. */
  #overflowController = new OverflowController(this, {
    apply: state => this.#applyOverflow(state),
    // If CSS caps the list with a max-inline-size (for example in comboboxes), use that cap so a
    // previously collapsed list can reveal more tags after its container grows again without visually
    // stretching the list.
    availableSize: () => Math.max(this.getBoundingClientRect().width, this.#getMaxInlineSize()),
    collapseFrom: 'start',
    // The list may be sized by its tags, for example in comboboxes
    defer: true,
    enabled: () => !!this.stacked,
    items: () => this.tags,
    // Keep at least one actual tag visible next to the stack counter. Otherwise users only see
    // the number of hidden tags without any selected value context.
    minVisible: 1,
    overflowElement: () => this.stack,
    overflowSize: gap => {
      // The size is 0 while the stack is hidden; use the last known size in that case
      this.stackInlineSize = this.stack?.getBoundingClientRect().width || this.stackInlineSize;

      return this.stackInlineSize + gap;
    },
    reveal: () => this.#revealTags(),
    // Use a small buffer to account for sub-pixel rounding errors that can cause layout oscillation
    // at certain zoom levels.
    tolerance: SUBPIXEL_BUFFER_PX
  });

  /** Manage keyboard navigation between tags. */
  #rovingTabindexController = new RovingTabindexController<Tag>(this, {
    direction: 'horizontal',
    focusInIndex: (elements: Tag[]) => {
      const index = elements.findIndex(el => this.#isFocusableElement(el));

      return index === -1 ? 0 : index;
    },
    elements: () => {
      if (!this.keyboardNavigation) {
        return [];
      }

      const stackTags =
        this.stacked &&
        this.stackTag &&
        this.stackTag.style.display !== 'none' &&
        this.#isFocusableElement(this.stackTag)
          ? [this.stackTag]
          : [];

      return [
        ...stackTags,
        ...(this.tags ?? []).filter(t => t.style.display !== 'none' && !!t.removable)
      ];
    },
    isFocusableElement: (el: Tag) => this.#isFocusableElement(el)
  });

  /** Disables removable tags in the tag list. */
  @property({ type: Boolean }) disabled?: boolean;

  /** @internal Whether the tag list manages keyboard navigation between removable tags. */
  @property({ attribute: false }) keyboardNavigation = true;

  /**
   * The size of the tag-list (determines size of tags inside the tag-list).
   *
   * @default 'md'
   */
  @property() size?: TagSize;

  /** @internal The stack element. */
  @query('.stack') stack?: HTMLElement;

  /** @internal The inline size of the stack element. */
  stackInlineSize = 0;

  /**
   * This will hide tags that do not fit inside the available space when set. It will also display a
   * counter that indicates the number of hidden tags.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) stacked?: boolean;

  /** @internal The number of stacked tags. Applicable only when `stacked` is set. */
  @state() stackSize = 0;

  /** @internal The tag used to display the stack. */
  @query('sl-tag') stackTag?: Tag;

  /** @internal The slotted tags. */
  @state() tags: Tag[] = [];

  /**
   * The variant of the tag-list and tags inside.
   *
   * @default 'neutral'
   */
  @property({ reflect: true }) variant?: TagVariant;

  override connectedCallback(): void {
    super.connectedCallback();

    this.setAttribute('role', 'list');
    this.#resetInitialVisibilityState();
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    this.#syncTags();

    if (changes.has('keyboardNavigation')) {
      this.#rovingTabindexController.clearElementCache();

      if (!this.keyboardNavigation) {
        this.#clearManagedTabindexes();
      }
    }

    this.#syncRovingTabindexController();

    if (changes.has('stacked')) {
      this.#resetInitialVisibilityState();

      if (!this.stacked) {
        this.stackSize = 0;
        this.removeAttribute('data-stacked-active');
        this.#revealTags();
      }
    }
  }

  override render(): TemplateResult {
    const hiddenTagsDescription =
      this.stacked && this.stackSize > 0 ? this.#getHiddenTagsDescription() : '';

    return html`
      ${
        this.stacked
          ? html`
              <sl-tag
                .tooltip=${hiddenTagsDescription}
                class="stack"
                role="listitem"
                size=${ifDefined(this.size)}
                variant=${ifDefined(this.variant)}>
                +${this.stackSize}
              </sl-tag>
            `
          : nothing
      }
      <div @sl-remove=${this.#onRemove} class="list">
        <slot @slotchange=${this.#onSlotChange}></slot>
      </div>
    `;
  }

  #getHiddenTagsDescription(): string {
    const labels = this.tags
      .filter(tag => tag.style.display === 'none')
      .map(tag => tag.label)
      .join(', ');

    return `${msg('List of hidden elements', { id: 'sl.tag.listOfHiddenElements' })}: ${labels}`;
  }

  #onRemove(event: SlRemoveEvent & { target: Tag }): void {
    const elements = this.#rovingTabindexController.elements,
      index = elements.indexOf(event.target),
      nextIndex = index === 0 ? 1 : index - 1,
      nextFocusableTag = elements[nextIndex];

    if (!nextFocusableTag) {
      return;
    }

    this.#rovingTabindexController.focusToElement(nextFocusableTag);
  }

  #isFocusableElement(el: Tag): boolean {
    return el === this.stackTag || !el.disabled || !!el.removable;
  }

  #onSlotChange(event: Event & { target: HTMLSlotElement }): void {
    this.tags.forEach(tag => {
      tag.navigationDescription = undefined;
      this.#restoreTagMaxInlineSize(tag);
      this.#restoreTagDisabledState(tag);
      tag.removeAttribute('role');
    });

    this.tags = Array.from(event.target.assignedElements({ flatten: true })).filter(
      (el): el is Tag => el instanceof Tag
    );

    this.#syncTags();

    this.#clearRovingTabindexCache();

    // Resolve the first layout immediately, without waiting for the next frame.
    if (this.#hasResolvedInitialVisibility) {
      this.#overflowController.schedule();
    } else {
      this.#overflowController.update();
    }
  }

  #syncTags(): void {
    const navigationDescription = msg('Use arrow keys to move between removable tags.', {
      id: 'sl.tagList.navigationInstructions'
    });

    this.tags.forEach(tag => {
      tag.navigationDescription =
        this.keyboardNavigation && tag.removable ? navigationDescription : undefined;
      this.#syncTagDisabledState(tag);
      tag.size = this.size;
      tag.variant = this.variant;
      tag.setAttribute('role', 'listitem');
    });
  }

  #syncTagDisabledState(tag: Tag): void {
    if (this.disabled && tag.removable) {
      if (!this.#tagDisabledState.has(tag)) {
        this.#tagDisabledState.set(tag, tag.disabled);
      }

      tag.disabled = true;
    } else {
      this.#restoreTagDisabledState(tag);
    }
  }

  #restoreTagDisabledState(tag: Tag): void {
    if (!this.#tagDisabledState.has(tag)) {
      return;
    }

    tag.disabled = this.#tagDisabledState.get(tag);
    this.#tagDisabledState.delete(tag);
  }

  #setTagMaxInlineSize(tag: Tag, maxInlineSize: number): void {
    if (!this.#tagMaxInlineSizeState.has(tag)) {
      this.#tagMaxInlineSizeState.set(tag, tag.style.maxInlineSize);
    }

    tag.style.maxInlineSize = `${Math.max(0, maxInlineSize)}px`;
  }

  #restoreTagMaxInlineSize(tag: Tag): void {
    if (!this.#tagMaxInlineSizeState.has(tag)) {
      return;
    }

    tag.style.maxInlineSize = this.#tagMaxInlineSizeState.get(tag) ?? '';
    this.#tagMaxInlineSizeState.delete(tag);
  }

  /** Show all tags at their natural size. */
  #revealTags(): void {
    this.tags.forEach(tag => {
      tag.style.display = '';
      this.#restoreTagMaxInlineSize(tag);
    });
  }

  #applyOverflow({
    availableSize,
    gap,
    overflowing,
    overflowSize,
    sizes,
    visible
  }: OverflowState): void {
    if (!this.stack) {
      return;
    }

    this.tags.forEach((tag, index) => {
      if (!visible[index]) {
        tag.style.display = 'none';
      }
    });

    // Take the stack into account if there isn't enough space
    this.#constrainLastVisibleTag(
      overflowing ? availableSize - overflowSize : availableSize,
      sizes,
      gap
    );

    // Excluded tags are not taken into account for rovingTabindex, so there is a tabindex 0 left,
    // when we exclude them, we need to set tabindex -1 explicitly.
    this.tags.forEach(tag => {
      if (tag.style.display === 'none') {
        tag.tabIndex = -1;
      }
    });

    // Calculate the stack size based on the visibility of the tags
    this.stackSize = this.tags.reduce(
      (acc, tag) => (tag.style.display === 'none' ? acc + 1 : acc),
      0
    );
    this.toggleAttribute('data-stacked-active', this.stackSize > 0);
    this.stack.style.display = this.stackSize === 0 ? 'none' : '';
    // Ensure legacy decoration classes are not kept on existing elements (e.g. after HMR).
    this.stack.classList.remove('double', 'triple');

    // Now that we updated the visibility of the tags, we need to clear the element cache
    this.#clearRovingTabindexCache();

    this.#resolveInitialVisibility();
  }

  /** Show the list after 2 passes; the first one runs before the stack has its final size. */
  #resolveInitialVisibility(): void {
    if (this.#hasResolvedInitialVisibility || !this.tags.length) {
      return;
    }

    this.#initialVisibilityPasses += 1;

    if (this.#initialVisibilityPasses >= 2) {
      this.#hasResolvedInitialVisibility = true;
      this.#syncInitialVisibilityState();
    } else {
      this.#overflowController.schedule();
    }
  }

  #getMaxInlineSize(): number {
    const maxInlineSize = Number.parseFloat(getComputedStyle(this).maxInlineSize);

    return Number.isFinite(maxInlineSize) ? maxInlineSize : 0;
  }

  #constrainLastVisibleTag(availableWidth: number, sizes: number[], gap: number): void {
    const visibleTagIndexes = this.tags
      .map((tag, index) => (tag.style.display === 'none' ? undefined : index))
      .filter((index): index is number => index !== undefined);

    if (!visibleTagIndexes.length) {
      return;
    }

    const lastVisibleTagIndex = visibleTagIndexes.at(-1)!,
      usedWidth = visibleTagIndexes
        .slice(0, -1)
        .reduce((total, index) => total + sizes[index] + gap, 0),
      maxInlineSize = availableWidth - usedWidth;

    if (sizes[lastVisibleTagIndex] > maxInlineSize + SUBPIXEL_BUFFER_PX) {
      this.#setTagMaxInlineSize(this.tags[lastVisibleTagIndex], maxInlineSize);
    }
  }

  #clearRovingTabindexCache(): void {
    this.#rovingTabindexController.clearElementCache();
    this.#syncRovingTabindexController();
  }

  #clearManagedTabindexes(): void {
    this.tags.forEach(tag => {
      tag.removeAttribute('tabindex');
      tag.requestUpdate();
    });

    if (this.stackTag) {
      this.stackTag.removeAttribute('tabindex');
      this.stackTag.requestUpdate();
    }
  }

  #syncRovingTabindexController(): void {
    const hasManagedElements =
      this.keyboardNavigation && this.#rovingTabindexController.elements.length > 0;

    if (hasManagedElements && !this.#rovingTabindexManaged) {
      this.#rovingTabindexController.manage();
      this.#rovingTabindexManaged = true;
    } else if (!hasManagedElements && this.#rovingTabindexManaged) {
      this.#rovingTabindexController.unmanage();
      this.#rovingTabindexManaged = false;
    }
  }
}
