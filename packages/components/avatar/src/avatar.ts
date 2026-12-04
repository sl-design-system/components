import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Badge } from '@sl-design-system/badge';
import { Tooltip } from '@sl-design-system/tooltip';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import styles from './avatar.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-avatar': Avatar;
  }
}

export type AvatarColor =
  | 'blue'
  | 'green'
  | 'grey'
  | 'orange'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow';
export type AvatarEmphasis = 'subtle' | 'bold';
export type AvatarShape = 'circle' | 'square';
export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';

/**
 * An avatar component to show a picture, initials or icon, to provide a quickly recognizable
 * representation of a user.
 *
 * ```html
 * <sl-avatar
 *   display-name="Lynn Smith"
 *   picture-url="http://sanomalearning.design/avatars/lynn.png"></sl-avatar>
 * ```
 *
 * @customElement sl-avatar
 *
 * @csspart avatar - The container for positioning the badge.
 * @csspart initials - The initials to display when no picture is set.
 * @csspart name - The display name, either a `<span>` or `<a>` if `href` is set.
 * @csspart picture - The element containing the image, initials or fallback content.
 * @csspart tooltip - The tooltip that is shown when the display name overflows.
 * @csspart wrapper - The wrapper element around the image and name.
 *
 * @slot badge - The badge to display on the avatar.
 * @slot - The subheading of the avatar.
 * @slot fallback - The fallback content to display when no picture is set.
 */
export class Avatar extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-tooltip': Tooltip
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Observe the size of various elements. */
  #observer = new ResizeObserver(() => this.#onResize());

  /** The slotted badge element. */
  badge?: Badge;

  /** @internal The clip-path cutout for the badge. */
  @state() clipPath?: string;

  /**
   * The color of the avatar.
   *
   * @default grey
   */
  @property({ reflect: true }) color?: AvatarColor;

  /**
   * The initials that need to be displayed. If none are set they are determined based on the
   * displayName .
   */
  @property({ attribute: 'display-initials' }) displayInitials?: string;

  /** The name that needs to be displayed. */
  @property({ attribute: 'display-name' }) displayName?: string;

  /**
   * The emphasis of the avatar.
   *
   * @default subtle
   */
  @property({ reflect: true }) emphasis?: AvatarEmphasis;

  /** An optional URL that will be used for linking the display name. */
  @property() href?: string;

  /** This hides the name when set to true. */
  @property({ type: Boolean, reflect: true, attribute: 'image-only' }) imageOnly?: boolean;

  /** @internal The initials, either explicitly via displayInitials, or implicitly via displayName. */
  @state() initials = '';

  /** The url of the avatar image. */
  @property({ attribute: 'picture-url' }) pictureUrl?: string;

  /** The shape of the avatar. Defaults to 'circle'. */
  @property({ reflect: true }) shape?: AvatarShape;

  /** The size of the avatar. */
  @property({ reflect: true }) size: AvatarSize = 'md';

  /** @internal Whether the tooltip is visible. */
  @state() tooltip?: boolean;

  /** If true, will display the name below the image. */
  @property({ type: Boolean, reflect: true }) vertical?: boolean;

  override connectedCallback(): void {
    super.connectedCallback();

    this.#observer.observe(this);
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('displayName') || changes.has('displayInitials')) {
      if (this.displayInitials) {
        this.initials = this.displayInitials;
      } else if (this.displayName) {
        const names = this.displayName.split(' ');

        this.initials = names.length > 1 ? names[0][0] + names[names.length - 1][0] : names[0][0];
      } else {
        this.initials = '';
      }
    }

    if (changes.has('shape')) {
      requestAnimationFrame(() => this.#onResize());
    }
  }

  override render(): TemplateResult {
    const avatar = this.renderAvatar();

    return this.href
      ? html`<a href=${this.href} part="wrapper">${avatar}</a>`
      : html`<div part="wrapper">${avatar}</div>`;
  }

  renderAvatar(): TemplateResult {
    return html`
      <div part="avatar">
        <slot @slotchange=${this.#onSlotChange} name="badge"></slot>
        <div part="picture" style=${styleMap({ clipPath: this.clipPath })}>
          ${
            this.pictureUrl
              ? html`
                  <img
                    @error=${this.#onError}
                    part="image"
                    src=${this.pictureUrl}
                    alt=${ifDefined(this.imageOnly ? this.displayName : '')} />
                `
              : html`
                  <slot name="fallback">
                    <span part="initials">${this.initials}</span>
                  </slot>
                `
          }
        </div>
      </div>
      ${
        this.imageOnly
          ? nothing
          : html`
              ${
                this.tooltip
                  ? html`<sl-tooltip for="name" part="tooltip">${this.displayName}</sl-tooltip>`
                  : nothing
              }
              <span id="name" part="name">${this.displayName}</span>
              <slot></slot>
            `
      }
    `;
  }

  #onError(): void {
    this.pictureUrl = undefined;
  }

  #onResize(): void {
    const outlineOffset = parseInt(getComputedStyle(this).outlineOffset || '0'),
      {
        top: badgeTop = 0,
        right: badgeRight = 0,
        width: badgeWidth = 0,
        height: badgeHeight = 0
      } = this.badge?.getBoundingClientRect() ?? {},
      badgeRadius = badgeHeight / 2,
      {
        top: pictureTop,
        right: pictureRight,
        width: pictureSize
      } = this.renderRoot.querySelector('[part="picture"]')!.getBoundingClientRect();

    // Calculate the bounds of the cutout path for the badge
    const cutoutTop = badgeTop - pictureTop - outlineOffset,
      cutoutRight = badgeRight - pictureRight + pictureSize - badgeRadius,
      cutoutBottom = cutoutTop + badgeHeight + 2 * outlineOffset,
      cutoutLeft = cutoutRight - badgeWidth + badgeRadius * 2;

    if (badgeHeight && pictureSize) {
      // First draws a rectangle with the same size of the avatar image in clockwise direction,
      // then draws a round/pill shape with the same size of the badge + a margin around the badge,
      // in counter-clockwise direction. The change in direction creates a cutout path.
      this.clipPath = `path('M 0 0 L ${pictureSize} 0 L ${pictureSize} ${pictureSize} L 0 ${pictureSize} L 0 0 M ${cutoutLeft} ${cutoutTop} A 1 1 0 0 0 ${cutoutLeft} ${cutoutBottom} L ${cutoutRight} ${cutoutBottom} A 1 1 0 0 0 ${cutoutRight} ${cutoutTop} L ${cutoutLeft} ${cutoutTop} Z')`;
    } else {
      this.clipPath = undefined;
    }

    const name = this.renderRoot.querySelector<HTMLElement>('[part="name"]');

    // Check if the name overflows and if so, enable the tooltip
    this.tooltip =
      !!name && (name.offsetWidth < name.scrollWidth || name.offsetHeight + 4 < name.scrollHeight);
  }

  #onSlotChange(event: Event & { target: HTMLSlotElement }): void {
    this.badge = event.target
      .assignedElements({ flatten: true })
      .find((el): el is Badge => el instanceof Badge);

    if (this.badge) {
      this.#observer.observe(this.badge);
    }
  }
}
