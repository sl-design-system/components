import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  svg
} from 'lit';
import { query, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { ComponentAnatomyItem } from './component-anatomy-item.js';
import styles from './component-anatomy.css' with { type: 'css' };

/** Distance from the edge of the component to the center of a marker. */
const MARKER_OFFSET = 44;

/** Diameter of a marker. */
const MARKER_SIZE = 24;

/** Minimum distance between the centers of two markers on the same side. */
const MARKER_SPACING = MARKER_SIZE + 8;

/** How far from the right edge the marker of a part that covers the whole component is placed. */
const FULL_PART_INSET = 12;

type Side = 'above' | 'below';

interface Marker {
  number: number;
  side: Side;
  /** Center of the marker, relative to the stage. */
  x: number;
  y: number;
  /** Where the line touches the part, relative to the stage. */
  anchorX: number;
  anchorY: number;
  /** Horizontal extent of the part, relative to the stage. */
  partLeft: number;
  partRight: number;
}

/** Keeps the end of a line this far from the left and right edges of its part. */
const ANCHOR_INSET = 4;

/**
 * Shows the anatomy of a component: the component on a dot grid, with numbered markers and lines
 * pointing at its parts, followed by a legend that describes each part.
 *
 * ```html
 * <doc-component-anatomy>
 *   <sl-button>…</sl-button>
 *   <doc-component-anatomy-item selector="::part(button)" heading="Container">
 *     Gives the button its shape, fill and clickable area.
 *   </doc-component-anatomy-item>
 * </doc-component-anatomy>
 * ```
 *
 * @slot - The component to annotate. Only the first element is used.
 * @slot list - `<doc-component-anatomy-item>` elements, one per part. Items put themselves in this
 *   slot, so you don't need to set `slot="list"`.
 * @csspart canvas - The dot grid around the component.
 * @csspart legend - The table with the description of each part.
 */
export class ComponentAnatomy extends LitElement {
  /** @internal */
  static styles: CSSResultGroup = styles;

  /** Elements we already warned about, with the selector that failed. */
  #warned = new WeakMap<ComponentAnatomyItem, string>();

  /** The items in the list slot, in order. */
  #items: ComponentAnatomyItem[] = [];

  /** The element each item points at, if any. */
  #resolved = new Map<ComponentAnatomyItem, Element>();

  /** Incremented on each resolve, so a stale async resolve can bail out. */
  #generation = 0;

  #frame?: number;

  /**
   * Rules that highlight the legend row and line of the marker under the pointer, in CSS only. One
   * rule per marker, since CSS can't match a marker's number to a row's position by itself.
   */
  #hoverSheet = new CSSStyleSheet();

  #mutationObserver = new MutationObserver(() => void this.#resolve());

  #resizeObserver = new ResizeObserver(() => this.#scheduleMeasure());

  /** The component in the default slot. */
  #target?: Element;

  /** @internal */
  @query('.stage') stage?: HTMLElement;

  /** @internal The markers currently drawn. */
  @state() markers: Marker[] = [];

  /** @internal The number of the legend item under the pointer. */
  @state() highlighted?: number;

  override connectedCallback(): void {
    super.connectedCallback();

    this.addEventListener('doc-anatomy-item-change', this.#onItemChange);
    this.addEventListener('pointerover', this.#onPointerOver);
    this.addEventListener('pointerleave', this.#onPointerLeave);

    if (this.hasUpdated) {
      void this.#resolve();
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener('doc-anatomy-item-change', this.#onItemChange);
    this.removeEventListener('pointerover', this.#onPointerOver);
    this.removeEventListener('pointerleave', this.#onPointerLeave);

    this.#mutationObserver.disconnect();
    this.#resizeObserver.disconnect();

    if (this.#frame) {
      cancelAnimationFrame(this.#frame);
      this.#frame = undefined;
    }

    super.disconnectedCallback();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.shadowRoot!.adoptedStyleSheets = [
      ...this.shadowRoot!.adoptedStyleSheets,
      this.#hoverSheet
    ];
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('markers')) {
      this.#hoverSheet.replaceSync(
        this.markers
          .map(({ number }) => {
            const hovered = `.marker[data-number="${number}"]:hover`;

            return `
              .overlay:has(${hovered}) path[data-number="${number}"] {
                stroke: var(--_highlight-color);
                stroke-width: 2;
              }
              .canvas:has(${hovered}) + .legend slot::slotted(doc-component-anatomy-item:nth-of-type(${number})) {
                --doc-component-anatomy-item-highlighted: true;
              }
            `;
          })
          .join('')
      );
    }
  }

  override render(): TemplateResult {
    return html`
      <div class="canvas" part="canvas">
        <div class="stage">
          <slot @slotchange=${this.#onDefaultSlotChange}></slot>
          <div class="overlay" aria-hidden="true">
            <svg class="lines">
              ${this.markers.map(
                marker =>
                  svg`<path class=${classMap({ highlighted: marker.number === this.highlighted })} data-number=${marker.number} d=${this.#linePath(marker)}></path>`
              )}
            </svg>
            ${this.markers.map(
              ({ number, x, y }) => html`
                <span
                  class=${classMap({ marker: true, highlighted: number === this.highlighted })}
                  data-number=${number}
                  style="translate: ${x}px ${y}px">
                  ${number}
                </span>
              `
            )}
          </div>
        </div>
      </div>
      <div class="legend" part="legend" role="list">
        <div class="header" aria-hidden="true">
          <span>Item</span>
          <span>Name</span>
          <span>Description</span>
          <span>Optional</span>
        </div>
        <slot name="list" @slotchange=${this.#onListSlotChange}></slot>
      </div>
    `;
  }

  /**
   * Recalculates the positions of the markers, e.g. after the layout changed in a way we can't
   * observe.
   */
  refresh(): void {
    void this.#resolve();
  }

  #onDefaultSlotChange(event: Event & { target: HTMLSlotElement }): void {
    this.#target = event.target.assignedElements({ flatten: true }).at(0);

    void this.#resolve();
  }

  #onListSlotChange(event: Event & { target: HTMLSlotElement }): void {
    this.#items = event.target
      .assignedElements({ flatten: true })
      .filter((el): el is ComponentAnatomyItem => el instanceof ComponentAnatomyItem);

    this.#items.forEach((item, index) => (item.number = index + 1));

    void this.#resolve();
  }

  #onItemChange = (): void => {
    void this.#resolve();
  };

  /**
   * Highlights the marker of the legend item under the pointer. The other direction, from marker to
   * legend item, is done in CSS (see `#hoverSheet`), but CSS in the shadow root can't see which
   * slotted item is hovered: `:host(:has(...))` doesn't match light DOM children.
   */
  #onPointerOver = (event: PointerEvent): void => {
    const item = event
      .composedPath()
      .find(
        (node): node is ComponentAnatomyItem =>
          node instanceof ComponentAnatomyItem && this.#items.includes(node)
      );

    this.#highlight(item?.resolved ? item.number : undefined);
  };

  #onPointerLeave = (): void => {
    this.#highlight(undefined);
  };

  #highlight(number?: number): void {
    if (number === this.highlighted) {
      return;
    }

    this.highlighted = number;
  }

  /** Finds the element each item points at and (re)starts observing them. */
  async #resolve(): Promise<void> {
    const generation = ++this.#generation,
      target = this.#target;

    // Wait for the component to be upgraded and rendered, so its shadow root can be searched.
    if (target?.localName.includes('-')) {
      await customElements.whenDefined(target.localName);
      await (target as Partial<LitElement>).updateComplete;
    }

    if (generation !== this.#generation || !this.isConnected) {
      return;
    }

    this.#resolved.clear();
    this.#mutationObserver.disconnect();
    this.#resizeObserver.disconnect();

    if (this.stage) {
      this.#resizeObserver.observe(this.stage);
    }

    if (target) {
      this.#mutationObserver.observe(target, { childList: true, subtree: true });
      this.#resizeObserver.observe(target);

      // Components can render parts later, e.g. a virtualized list adding rows after its first update
      if (target.shadowRoot) {
        this.#mutationObserver.observe(target.shadowRoot, { childList: true, subtree: true });
      }
    }

    for (const item of this.#items) {
      const element = target ? this.#query(target, item.selector) : undefined;

      item.resolved = !!element;

      if (element) {
        this.#resolved.set(item, element);
        this.#resizeObserver.observe(element);
        this.#warned.delete(item);
      } else if (target && this.#warned.get(item) !== item.selector) {
        this.#warned.set(item, item.selector ?? '');
        console.warn(
          `<doc-component-anatomy>: selector "${item.selector}" of item ${item.number} ("${item.heading}") does not match anything in <${target.localName}>.`
        );
      }
    }

    this.#scheduleMeasure();
  }

  #query(target: Element, selector = ''): Element | undefined {
    selector = selector.trim();

    if (selector === '' || selector === ':host') {
      return target;
    }

    const shadowRoot = target.shadowRoot,
      part = /^::part\(\s*([\w-]+)\s*\)$/.exec(selector);

    if (part) {
      return shadowRoot?.querySelector(`[part~="${part[1]}"]`) ?? undefined;
    }

    try {
      if (target.matches(selector)) {
        return target;
      }

      return (
        target.querySelector(selector) ??
        shadowRoot?.querySelector(selector) ??
        this.#queryNested(target, selector) ??
        (shadowRoot ? this.#queryNested(shadowRoot, selector) : undefined)
      );
    } catch {
      // Invalid selector
      return undefined;
    }
  }

  /**
   * Searches the shadow roots of the elements inside `root`, and theirs, in document order. Used as
   * a last resort, so parts of nested components (e.g. the heading of a menu item group inside a
   * menu) can be pointed at.
   */
  #queryNested(root: Element | ShadowRoot, selector: string): Element | undefined {
    for (const host of root.querySelectorAll('*')) {
      if (host.shadowRoot) {
        const match =
          host.shadowRoot.querySelector(selector) ?? this.#queryNested(host.shadowRoot, selector);

        if (match) {
          return match;
        }
      }
    }

    return undefined;
  }

  #scheduleMeasure(): void {
    if (this.#frame) {
      return;
    }

    this.#frame = requestAnimationFrame(() => {
      this.#frame = undefined;
      this.#measure();
    });
  }

  /** Calculates where each marker and line goes, based on the current layout. */
  #measure(): void {
    const target = this.#target;

    if (!target || !this.stage) {
      this.markers = [];
      return;
    }

    const stageRect = this.stage.getBoundingClientRect(),
      relative = (rect: DOMRect) => ({
        top: rect.top - stageRect.top,
        right: rect.right - stageRect.left,
        bottom: rect.bottom - stageRect.top,
        left: rect.left - stageRect.left
      }),
      t = relative(target.getBoundingClientRect()),
      middle = (t.top + t.bottom) / 2;

    const markers = this.#items.flatMap(item => {
      const element = this.#resolved.get(item);
      if (!element || !item.number) {
        return [];
      }

      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        return [];
      }

      const r = relative(rect),
        coversTarget =
          r.left <= t.left + 1 &&
          r.right >= t.right - 1 &&
          r.top <= t.top + 1 &&
          r.bottom >= t.bottom - 1,
        side: Side = !coversTarget && (r.top + r.bottom) / 2 <= middle ? 'above' : 'below',
        anchorX = coversTarget ? r.right - FULL_PART_INSET : (r.left + r.right) / 2;

      return [
        {
          number: item.number,
          side,
          x: anchorX,
          y: side === 'above' ? t.top - MARKER_OFFSET : t.bottom + MARKER_OFFSET,
          anchorX,
          anchorY: side === 'above' ? r.top : r.bottom,
          partLeft: r.left,
          partRight: r.right
        } satisfies Marker
      ];
    });

    this.#spread(
      markers.filter(m => m.side === 'above'),
      stageRect.width
    );
    this.#spread(
      markers.filter(m => m.side === 'below'),
      stageRect.width
    );

    this.markers = markers;
  }

  /** Moves markers on the same side apart so they don't overlap, keeping them inside the stage. */
  #spread(markers: Marker[], width: number): void {
    markers.sort((a, b) => a.x - b.x);

    for (let i = 1; i < markers.length; i++) {
      markers[i].x = Math.max(markers[i].x, markers[i - 1].x + MARKER_SPACING);
    }

    const max = width - MARKER_SIZE / 2;
    for (let i = markers.length - 1; i >= 0; i--) {
      const limit = i === markers.length - 1 ? max : markers[i + 1].x - MARKER_SPACING;

      markers[i].x = Math.max(MARKER_SIZE / 2, Math.min(markers[i].x, limit));
    }

    // If a marker moved but is still above or below its part, drop the line straight down
    // instead of bending it back to the part's center. Lines of wide parts that share a center
    // (e.g. full-width rows) would otherwise run on top of each other.
    for (const marker of markers) {
      const inset = Math.min(ANCHOR_INSET, (marker.partRight - marker.partLeft) / 2);

      marker.anchorX = Math.min(
        Math.max(marker.x, marker.partLeft + inset),
        marker.partRight - inset
      );
    }
  }

  /** A line from the edge of the marker to the part, with a bend if the marker was moved sideways. */
  #linePath({ side, x, y, anchorX, anchorY }: Marker): string {
    // Snap to half pixels so 1px lines stay crisp
    const snap = (n: number) => Math.round(n) + 0.5,
      startY = side === 'above' ? y + MARKER_SIZE / 2 : y - MARKER_SIZE / 2;

    if (Math.abs(x - anchorX) < 1) {
      return `M${snap(anchorX)} ${startY}V${anchorY}`;
    }

    const bendY = (startY + anchorY) / 2;

    return `M${snap(x)} ${startY}V${bendY}H${snap(anchorX)}V${anchorY}`;
  }
}
