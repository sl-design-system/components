import {
  faArrowRotateLeft,
  faArrowRotateRight,
  faBlockQuote,
  faBold,
  faDownLeftAndUpRightToCenter,
  faIndent,
  faItalic,
  faKeyboardDown,
  faLink,
  faListOl,
  faListUl,
  faOutdent,
  faStrikethrough,
  faUnderline,
  faUpRightAndDownLeftFromCenter
} from '@fortawesome/pro-regular-svg-icons';
import {
  faBlockQuote as fasBlockQuote,
  faBold as fasBold,
  faItalic as fasItalic,
  faLink as fasLink,
  faListOl as fasListOl,
  faListUl as fasListUl,
  faStrikethrough as fasStrikethrough,
  faUnderline as fasUnderline
} from '@fortawesome/pro-solid-svg-icons';
import { LOCALE_STATUS_EVENT, localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { Dialog, type SlDialogToggleEvent } from '@sl-design-system/dialog';
import { FormControlMixin, FormField } from '@sl-design-system/form';
import { Icon, type IconDefinition } from '@sl-design-system/icon';
import { Popover } from '@sl-design-system/popover';
import { Option, Select } from '@sl-design-system/select';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { TextField } from '@sl-design-system/text-field';
import { ToggleButton } from '@sl-design-system/toggle-button';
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
import { live } from 'lit/directives/live.js';
import { baseKeymap } from 'prosemirror-commands';
import { history, redoDepth, undoDepth } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { DOMSerializer, type Mark, type Schema } from 'prosemirror-model';
import { EditorState, Plugin, TextSelection, type Transaction } from 'prosemirror-state';
import { Decoration, DecorationSet, type EditorProps, EditorView } from 'prosemirror-view';
import { SET_HTML_META, setHTML } from './commands.js';
import { DockedToolbarController } from './docked-toolbar.js';
import {
  type EditorFeature,
  type EditorFeatureContext,
  type RichTextEditorFeatures,
  getOptInFeatures,
  hasNewFeature,
  onFeatureRegistered,
  registerFeature,
  resolveFeatures
} from './features/index.js';
import { buildInputRules } from './input-rules.js';
import { buildKeymap, buildListKeymap } from './keymap.js';
import contentStyles from './rich-text-editor-content.css' with { type: 'css' };
import styles from './rich-text-editor.css' with { type: 'css' };
import { type EditorMarks, type EditorNodes, buildSchema } from './schema.js';
import {
  TOOLBAR_GROUPS,
  type ToolbarItem,
  buildToolbarItems,
  getBlockType,
  getLinkRange,
  linkRangeAt,
  setBlockTypeCommand
} from './toolbar.js';
import {
  createContentNode,
  getHTML,
  getText,
  hasMaxLength,
  isEmptyDocument,
  normalizeHref,
  parseHTML
} from './utils.js';

export type SlEnterFullscreenEvent = CustomEvent<void>;

export type SlExitFullscreenEvent = CustomEvent<void>;

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-enter-fullscreen': SlEnterFullscreenEvent;
    'sl-exit-fullscreen': SlExitFullscreenEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-rich-text-editor': RichTextEditor;
  }
}

/** Only register the icons that aren't there yet, so a page that registers them too gets no warning. */
const registerIcons = (icons: IconDefinition[]): void => {
  const missing = icons.filter(icon => !window.SLDS?.icons?.[`${icon.prefix}-${icon.iconName}`]);

  if (missing.length) {
    Icon.register(...missing);
  }
};

registerIcons([
  faArrowRotateLeft,
  faArrowRotateRight,
  faBlockQuote,
  faBold,
  faDownLeftAndUpRightToCenter,
  faIndent,
  faItalic,
  faKeyboardDown,
  faLink,
  faListOl,
  faListUl,
  faOutdent,
  faStrikethrough,
  faUnderline,
  faUpRightAndDownLeftFromCenter,
  fasBlockQuote,
  fasBold,
  fasItalic,
  fasLink,
  fasListOl,
  fasListUl,
  fasStrikethrough,
  fasUnderline
] as IconDefinition[]);

let nextUniqueId = 0;

/** An array with the same features is not a change, since a change makes the editor start over. */
const featuresChanged = (value?: RichTextEditorFeatures, old?: RichTextEditorFeatures): boolean =>
  Array.isArray(value) && Array.isArray(old)
    ? value.length !== old.length || value.some((item, index) => item !== old[index])
    : value !== old;

/**
 * A rich text editor form control, built on ProseMirror. The toolbar, footer and field chrome live
 * in shadow DOM; the editable itself is a light DOM child that is slotted in, so native selection,
 * IME, autocorrect and dictation behave on every browser.
 *
 * Use it inside an `<sl-form-field>` for the label and hint, like any other form control.
 *
 * ```html
 * <sl-form-field label="Lesson description" hint="Students see this above the assignment.">
 *   <sl-rich-text-editor
 *     features="default code character-count"
 *     maxlength="2000"></sl-rich-text-editor>
 * </sl-form-field>
 * ```
 *
 * @slot footer - Text shown at the start of the footer, such as a hint about markdown shortcuts.
 * @slot toolbar-end - Custom actions at the end of the toolbar.
 *
 * @csspart toolbar - The formatting toolbar.
 * @csspart footer - The footer with the footer slot and the character count.
 *
 * @cssstate empty - Set when the editor has no content.
 */
@localized()
export class RichTextEditor extends FormControlMixin(
  ScopedElementsMixin(ElementInternalsMixin(LitElement))
) {
  /** @internal */
  static formAssociated = true;

  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-icon': Icon,
      'sl-option': Option,
      'sl-popover': Popover,
      'sl-select': Select,
      'sl-dialog': Dialog,
      'sl-form-field': FormField,
      'sl-text-field': TextField,
      'sl-toggle-button': ToggleButton
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** The value as last set from code or emitted, used to decide whether to emit `sl-change`. */
  #committedValue = '';

  /** The light DOM element ProseMirror renders into. */
  #content = document.createElement('div');

  /** Docks the toolbar above the on-screen keyboard on touch devices. */
  #dock = new DockedToolbarController(this, {
    overlay: () => this.querySelector<HTMLElement>(':scope > [slot="content"][data-docked]'),
    toolbar: () => this.renderRoot.querySelector<HTMLElement>('[part="toolbar"]'),
    view: () => this.view,
    scroller: () =>
      this.fullscreen ? this.renderRoot.querySelector<HTMLElement>('.fullscreen-body') : undefined
  });

  /** Controller for managing event listeners. */
  #eventController = new AbortController();

  /** The resolved set of features. */
  #features = resolveFeatures();

  /** Keeps what the user can undo. */
  #history?: Plugin;

  /** Unique id prefix for elements in the shadow root. */
  #id = `sl-rich-text-editor-${nextUniqueId++}`;

  /** The value to go back to when the form is reset. */
  #initialValue = '';

  /** The range the link popover or link sheet applies to. */
  #linkRange?: { from: number; to: number };

  /** Keeps the editable's ARIA in sync with what `sl-form-field` and `sl-label` set on the host. */
  #observer = new MutationObserver(() => this.#syncContentAttributes());

  /** What the features outside the default set add to the editor. */
  #optInFeatures: EditorFeature[] = [];

  /**
   * The value as last set from code, until the user changes the text. The editor drops what it has
   * no feature for, so this still has everything when that feature is added later.
   */
  #originalValue?: string;

  /** The status of each feature, by its name. The last one is shown. */
  #statuses = new Map<string, string>();

  /** The toolbar buttons for the enabled features. */
  #toolbarItems: ToolbarItem[] = [];

  /** The only button in the toolbar that is a Tab stop; the arrow keys go to the others. */
  #toolbarStop?: HTMLElement;

  /** The value of the content in the editor. */
  #value = '';

  /**
   * Whether the editor can be opened full screen, for longer texts on small screens. Defaults to on
   * for touch devices, which have a full-screen button in the field and in the docked toolbar.
   * Other devices have no button; turn this on to use `enterFullscreen()` there.
   */
  @property({ type: Boolean, attribute: 'allow-fullscreen' }) allowFullscreen?: boolean;

  /** @internal Emits when the focus leaves the component. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /** @internal Emits when the value changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<string>>;

  /** @internal The number of characters in the editor. */
  @state() characterCount = 0;

  /** Whether the editor is disabled; when set no interaction is possible. */
  @property({ type: Boolean, reflect: true }) override disabled?: boolean;

  /** @internal Whether the toolbar is docked above the on-screen keyboard. */
  @cssState()
  get docked(): boolean {
    return this.#dock.docked;
  }

  /** @internal Whether the editor has no content. */
  @state() @cssState() empty = true;

  /** @internal Emits when the editor opens full screen. */
  @event({ name: 'sl-enter-fullscreen' })
  enterFullscreenEvent!: EventEmitter<SlEnterFullscreenEvent>;

  /** @internal Emits when the editor returns from full screen. */
  @event({ name: 'sl-exit-fullscreen' }) exitFullscreenEvent!: EventEmitter<SlExitFullscreenEvent>;

  /**
   * Which features this editor has, as a space-separated list of tokens read left to right: a name
   * adds a feature, `default` adds the standard set and `-name` removes one. The standard set is
   * bold, italic, underline, strike, link, headings, bullet-list, ordered-list, quote and history.
   * The opt-in features are `code` and `character-count`, and the features you add with
   * `RichTextEditor.register()`, such as `checklist` and `mentions`.
   *
   * The property also takes an array, which can hold features that only this editor uses. Keep
   * using the same feature objects, because other ones make the editor start over.
   *
   * @default 'default'
   */
  @property({ hasChanged: featuresChanged }) features?: RichTextEditorFeatures;

  /** @internal Emits when the component gains focus. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  /** @internal Whether the browser disabled the editor, such as in a disabled `<fieldset>`. */
  @state() formDisabled = false;

  /** @internal Whether the editor is open full screen. */
  @state() @cssState() fullscreen = false;

  /** @internal Whether the link sheet edits an existing link (rather than adding one). */
  @state() linkEditing = false;

  /** @internal The address in the link popover or link sheet. */
  @state() linkHref = '';

  /** @internal The link popover. */
  @query('sl-popover') linkPopover?: Popover;

  /** @internal The text of the link in the link sheet. */
  @state() linkText = '';

  /** Maximum number of characters. Shown in the footer when the `character-count` feature is on. */
  @property({ type: Number, attribute: 'maxlength' }) maxLength?: number;

  /** Placeholder text shown while the editor is empty. */
  @property() placeholder?: string;

  /** Additional ProseMirror plugins. */
  @property({ attribute: false }) plugins?: Plugin[];

  /** Whether the editor is read-only: the toolbar is hidden and the text can only be selected. */
  @property({ type: Boolean, reflect: true }) readonly?: boolean;

  /** Whether the editor is a required field. */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /** @internal Incremented on every editor state change, so the toolbar re-renders. */
  @state() revision = 0;

  /**
   * The number of lines of plain text that are visible at first. The editor grows when the text
   * needs more space, but never gets smaller than this.
   *
   * @default 6
   */
  @property({ type: Number }) rows?: number;

  /** @internal A short text from a feature, shown in the footer. */
  @state() status = '';

  override get value(): string {
    return this.#value;
  }

  /** The value of the editor, as HTML. */
  @property()
  override set value(value: string | undefined) {
    const old = this.#value;

    this.#value = value ?? '';
    this.#originalValue = this.#value;

    if (this.view) {
      this.#completeOriginalValue();

      if (this.#originalValue !== getHTML(this.view.state)) {
        const original = this.#originalValue;

        setHTML(original)(this.view.state, this.view.dispatch);
        this.#originalValue = original;
      } else {
        this.#value = this.#originalValue;
      }
    }

    // Read it back, since the editor may have normalized the HTML.
    this.#committedValue = this.#value;

    this.requestUpdate('value', old);
  }

  /** The ProseMirror editor view instance. */
  view?: EditorView;

  /**
   * Makes features known by their name, for all editors. This doesn't turn them on: an editor only
   * has them when its `features` names them. Do this before the editors are on the page.
   */
  static register(...features: EditorFeature[]): void {
    features.forEach(registerFeature);
  }

  override connectedCallback(): void {
    super.connectedCallback();

    if (this.#eventController.signal.aborted) {
      this.#eventController = new AbortController();
    }

    this.addEventListener('click', this.#onClick, { signal: this.#eventController.signal });

    // Listens on the host, so leaving from the toolbar or a checkbox counts as well.
    this.addEventListener('focusout', this.#onFocusout, { signal: this.#eventController.signal });

    // The labels of the toolbar buttons are made only once.
    window.addEventListener(LOCALE_STATUS_EVENT, this.#onLocaleStatus, {
      signal: this.#eventController.signal
    });

    onFeatureRegistered(this.#onFeatureRegistered, this.#eventController.signal);

    this.#adoptContentStyles();

    this.#content.slot = 'content';
    this.#content.classList.add('sl-rich-text-editor-content');
    if (!this.#content.parentElement) {
      this.append(this.#content);
    }

    this.#observer.observe(this, {
      attributes: true,
      attributeFilter: ['aria-describedby', 'aria-label', 'data-label-id', 'show-validity']
    });

    this.setFormControlElement(this);

    // Disconnecting removes the view, so make a new one when the editor is back in the DOM.
    if (this.hasUpdated && hasNewFeature(this.features, this.#features)) {
      this.#updateFeatures();
    } else if (this.hasUpdated) {
      this.#createView();
    }
  }

  override disconnectedCallback(): void {
    this.#eventController.abort();
    this.#observer.disconnect();
    this.view?.destroy();
    this.view = undefined;

    // A dialog that is removed is not modal anymore when it comes back.
    this.fullscreen = false;

    super.disconnectedCallback();
  }

  formAssociatedCallback(): void {
    // Moving the editor to another form is not a reason to keep the changes of the user.
    if (!this.dirty) {
      this.#initialValue = this.#originalValue ?? this.#value;
    }
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  formResetCallback(): void {
    this.reset(this.#initialValue);
    this.changeEvent.emit(this.#value);
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.#createView();

    // In a template, the form is there before the properties are set.
    this.#initialValue = this.#originalValue ?? this.#value;
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    // Lit removes the attribute after rendering, which would be too late for `formDisabled`.
    if (changes.has('disabled') && !this.disabled) {
      this.removeAttribute('disabled');
    }

    if (changes.has('disabled') || changes.has('formDisabled') || changes.has('readonly')) {
      this.#dock.setFocused(this.#editable && this.#hasFocus());
    }

    if (changes.has('features')) {
      this.#updateFeatures();
    }

    // Without a view, such as before the first render, the value itself tells what is in it.
    if (changes.has('value') && !this.view) {
      const text = getText(this.#value);

      this.characterCount = text.length;
      this.empty = text.trim().length === 0;
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    // The editable lives in light DOM, so the toolbar points at it by element reference; an
    // `aria-controls` id can't reach across the shadow boundary.
    const toolbar = this.renderRoot.querySelector<HTMLElement>('[part="toolbar"]');
    if (toolbar) {
      toolbar.ariaControlsElements = [this.#content];
      this.#syncToolbarTabStop();
    }

    const editableChanged =
      changes.has('disabled') || changes.has('formDisabled') || changes.has('readonly');

    if (editableChanged && this.view) {
      // New node views make ProseMirror redraw them, so checkboxes pick up the new state.
      this.view.setProps({
        editable: () => this.#editable,
        markViews: this.#buildMarkViews(),
        nodeViews: this.#buildNodeViews(this.view.state.schema)
      });

      // This is only done for text that can change.
      if (this.#completeOriginalValue()) {
        const original = this.#originalValue!;

        setHTML(original)(this.view.state, this.view.dispatch);
        this.#originalValue = original;
        this.#committedValue = this.#value;
      }
    }

    if (editableChanged || changes.has('placeholder') || changes.has('required')) {
      this.#syncContentAttributes();
      // Re-apply the placeholder decoration and node views (checkboxes are disabled when read-only).
      this.view?.dispatch(this.view.state.tr.setMeta('addToHistory', false));
    }

    if (changes.has('fullscreen') || changes.has('rows')) {
      this.#syncRows();
    }

    if (changes.has('maxLength') || changes.has('required') || changes.has('value')) {
      this.#updateValueAndValidity();
    }
  }

  override render(): TemplateResult {
    const state = this.view?.state,
      footers = this.#optInFeatures.flatMap(
        feature =>
          feature.renderFooter?.({
            characterCount: this.characterCount,
            maxLength: this.maxLength
          }) ?? []
      ),
      // On touch devices the toolbar only shows while editing, docked above the keyboard.
      showToolbar = !this.readonly && (!this.#dock.touch || this.#dock.docked);

    const toolbar = showToolbar ? this.#renderToolbar(state) : nothing,
      content = html`<slot name="content"></slot>`,
      hasLink = this.#features.has('link') && !this.readonly,
      // Everything outside the full-screen dialog is inert, so the popover has to be in there.
      linkPopover = hasLink && !this.#dock.touch ? this.#renderLinkPopover() : nothing;

    return html`
      ${this.fullscreen ? nothing : toolbar} ${this.fullscreen ? nothing : content}
      ${
        // On touch, the field has a full-screen button in its corner while not editing. While editing,
        // the button is in the docked toolbar. On desktop there is no button.
        this.#dock.touch && this.#canEnterFullscreen && !this.fullscreen && !this.#dock.docked
          ? html`
              <sl-button
                @click=${() => void this.enterFullscreen()}
                aria-label=${this.#fullscreenLabel}
                class="enter-fullscreen"
                fill="ghost">
                <sl-icon name="far-up-right-and-down-left-from-center"></sl-icon>
              </sl-button>
            `
          : nothing
      }
      ${
        // The same editable is shown in a full-screen dialog, so content, caret and undo history
        // carry over; only the slot it is shown through moves.
        this.fullscreen
          ? html`
              <dialog
                @cancel=${this.#onFullscreenCancel}
                aria-labelledby="fullscreen-title"
                class="fullscreen">
                <header>
                  <h2 id="fullscreen-title">${this.#fieldLabel}</h2>
                  <sl-button
                    @click=${() => void this.exitFullscreen()}
                    class="fullscreen-done"
                    fill="link"
                    variant="primary">
                    ${msg('Done', { id: 'sl.richTextEditor.done' })}
                  </sl-button>
                </header>
                <div class="fullscreen-body">${content}</div>
                ${toolbar} ${linkPopover}
              </dialog>
            `
          : nothing
      }
      ${
        // The footer hides while the keyboard is open, so the space goes to the text.
        // Without a footer, a read-only editor still shows a status, such as a tick that isn't saved.
        !this.#dock.docked &&
        (footers.length || this.querySelector('[slot="footer"]') || (this.readonly && this.status))
          ? html`
              <div part="footer">
                <slot name="footer"></slot>
                <!-- Features announce their status themselves, also when there is no footer -->
                <span aria-hidden="true" class="status">${this.status}</span>
                ${footers}
              </div>
            `
          : nothing
      }
      ${hasLink && this.#dock.touch ? this.#renderLinkSheet() : nothing}
      ${this.fullscreen ? nothing : linkPopover}
    `;
  }

  /** Opens the editor full screen, keeping its content, caret and undo history. */
  async enterFullscreen(): Promise<void> {
    if (this.fullscreen || !this.#canEnterFullscreen) {
      return;
    }

    this.fullscreen = true;
    await this.updateComplete;

    this.renderRoot.querySelector<HTMLDialogElement>('dialog.fullscreen')?.showModal();
    this.view?.focus();
    this.enterFullscreenEvent.emit();
  }

  /** Returns from full screen to the form, with the editor focused. */
  async exitFullscreen(): Promise<void> {
    if (!this.fullscreen) {
      return;
    }

    this.renderRoot.querySelector<HTMLDialogElement>('dialog.fullscreen')?.close();
    this.fullscreen = false;
    await this.updateComplete;

    this.view?.focus();
    this.exitFullscreenEvent.emit();
  }

  override focus(options?: FocusOptions): void {
    this.view?.focus();
    this.#content.focus(options);
  }

  override setCustomValidity(message: string | Promise<string>): void {
    super.setCustomValidity(message);

    // Removing the custom error also removes the errors of the editor itself.
    this.updateInternalValidity();
  }

  /** @internal */
  override updateInternalValidity(): void {
    if (this.validity.customError) {
      return;
    }

    const { characterCount, maxLength } = this,
      over = hasMaxLength(maxLength) ? characterCount - maxLength : 0,
      tooLong = over > 0;

    this.elementInternals.setValidity(
      { valueMissing: !!this.required && this.empty, tooLong },
      tooLong
        ? msg(str`Please remove at least ${over} character(s).`, {
            id: 'sl.richTextEditor.validation.tooLong'
          })
        : msg('Please fill in this field.', { id: 'sl.form.validation.valueMissing' })
    );
  }

  /** Whether the given feature is enabled. */
  hasFeature(feature: string): boolean {
    return this.#features.has(feature);
  }

  #onBlockTypeChange(event: SlChangeEvent<string>): void {
    event.stopPropagation();

    if (!this.view) {
      return;
    }

    setBlockTypeCommand(this.view.state.schema, event.detail)(this.view.state, this.view.dispatch);
    this.view.focus();

    // The style can't change everywhere, such as in a list. The select then goes back to the old one.
    this.requestUpdate();
  }

  /** A click on the label of the field is a click on the host itself. */
  #onClick(event: Event): void {
    if (event.composedPath()[0] === this && !this.#disabled) {
      this.focus();
    }
  }

  #onDocChange(): void {
    if (!this.view) {
      return;
    }

    const { doc } = this.view.state,
      text = doc.textContent;

    this.characterCount = text.length;
    this.empty = isEmptyDocument(doc);
    // Without text, a list still has its items, with their ticks and ids.
    this.#value =
      this.empty && doc.childCount <= 1 && doc.firstChild?.isTextblock !== false
        ? ''
        : getHTML(this.view.state);
    this.#updateValueAndValidity();
  }

  /** An editor can name a feature that is only registered later. */
  #onFeatureRegistered = (): void => {
    if (this.hasUpdated && hasNewFeature(this.features, this.#features)) {
      this.#updateFeatures();
      this.requestUpdate();
    }
  };

  #onFocus(): void {
    // Read-only text can have the focus too, but that doesn't open a keyboard.
    this.#dock.setFocused(this.#editable);
    this.focusEvent.emit();
  }

  /** Focus moving into the toolbar or the link popover doesn't count as leaving the editor. */
  #onFocusout({ relatedTarget }: FocusEvent): void {
    if (relatedTarget) {
      if (!this.contains(relatedTarget as Node)) {
        this.#onLeave();
      }

      return;
    }

    // Nothing gets the focus, or it is not known yet, such as when the text moves to the full-screen
    // dialog. Safari doesn't focus a button that is clicked, so don't wait longer than that click.
    const controller = new AbortController(),
      options = { capture: true, signal: controller.signal };

    const onSettled = (): void => {
      if (!controller.signal.aborted) {
        controller.abort();

        if (!this.#hasFocus()) {
          this.#onLeave();
        }
      }
    };

    document.addEventListener('click', onSettled, options);
    document.addEventListener('submit', onSettled, options);
    requestAnimationFrame(onSettled);
  }

  #onLeave(): void {
    this.#dock.setFocused(false);
    this.blurEvent.emit();
    this.updateState({ touched: true });

    if (this.#value !== this.#committedValue) {
      this.#committedValue = this.#value;
      this.changeEvent.emit(this.#value);
    }
  }

  /** Escape, or the back gesture on Android, returns to the form. */
  #onFullscreenCancel(event: Event): void {
    event.preventDefault();
    void this.exitFullscreen();
  }

  #onLinkHrefChange(event: SlChangeEvent<string>): void {
    event.stopPropagation();

    this.linkHref = event.detail;
  }

  #onLocaleStatus = ({ detail }: WindowEventMap[typeof LOCALE_STATUS_EVENT]): void => {
    if (detail.status === 'ready' && this.view) {
      this.#toolbarItems = this.#buildToolbarItems(this.view.state.schema);
      this.requestUpdate();
    }
  };

  /** The dialog closes itself after this event. */
  #onLinkSheetCancel(event: Event): void {
    event.stopPropagation();
    this.#linkRange = undefined;
  }

  /** Enter (Done on a phone keyboard) in either field applies the link. */
  #onLinkSheetKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.isComposing) {
      this.#onLinkSheetSubmit(event);
    }
  }

  #onLinkSheetRemove(): void {
    const view = this.view,
      link = view?.state.schema.marks.link;

    if (view && link && this.#linkRange) {
      view.dispatch(view.state.tr.removeMark(this.#linkRange.from, this.#linkRange.to, link));
    }

    this.#closeLinkSheet();
  }

  #onLinkSheetSubmit(event: Event): void {
    event.preventDefault();

    const view = this.view,
      link = view?.state.schema.marks.link,
      range = this.#linkRange;

    if (!view || !link || !range) {
      return;
    }

    const href = normalizeHref(this.renderRoot.querySelector<TextField>('.link-url')?.value ?? ''),
      input = (this.renderRoot.querySelector<TextField>('.link-text')?.value ?? '').trim(),
      text = input || href;

    if (range.from < range.to && input === this.linkText.trim()) {
      // Only the address changed, so keep the formatting, badges and paragraphs of the text.
      const tr = view.state.tr.removeMark(range.from, range.to, link);

      if (href) {
        tr.addMark(range.from, range.to, link.create({ href }));
      }

      view.dispatch(tr.setSelection(TextSelection.create(tr.doc, range.to)).scrollIntoView());
    } else if (text) {
      // Keep the other marks of the text, and swap the link for the new one.
      const { doc } = view.state,
        first = range.from < range.to ? doc.nodeAt(range.from) : undefined,
        marks = link.removeFromSet(first?.marks ?? doc.resolve(range.from).marks()),
        node = view.state.schema.text(text, href ? [...marks, link.create({ href })] : marks),
        tr = view.state.tr.replaceRangeWith(range.from, range.to, node);

      view.dispatch(
        tr.setSelection(TextSelection.create(tr.doc, range.from + text.length)).scrollIntoView()
      );
    }

    this.#closeLinkSheet();
  }

  /** Return to the text once the sheet has closed; until then everything outside it is inert. */
  #onLinkSheetToggle(event: SlDialogToggleEvent): void {
    event.stopPropagation();

    if (!event.detail.open) {
      this.view?.focus();
    }
  }

  /**
   * The text field has submitted the form by now, and the text has focus again. Stop the rest of
   * the keystroke, or the browser submits the form a second time, or adds a line break to the
   * text.
   */
  #onLinkKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
    }
  }

  #onLinkSubmit(event: SubmitEvent): void {
    event.preventDefault();

    const view = this.view,
      link = view?.state.schema.marks.link;

    if (!view || !link) {
      return;
    }

    // Without a range, the link has already been applied.
    if (!this.#linkRange) {
      return;
    }

    const { from, to } = this.#linkRange,
      href = normalizeHref(this.linkHref);

    this.#linkRange = undefined;

    let tr = view.state.tr.removeMark(from, to, link);

    if (href) {
      if (from === to) {
        // Without a selection, insert the address as linked text.
        tr = tr.insertText(href, from).addMark(from, from + href.length, link.create({ href }));
        tr = tr.setSelection(TextSelection.create(tr.doc, from + href.length));
      } else {
        tr = tr.addMark(from, to, link.create({ href }));
      }
    }

    view.dispatch(tr);
    this.linkPopover?.hidePopover();

    view.focus();
  }

  #onLinkToggle(event: ToggleEvent): void {
    if (event.newState === 'open') {
      requestAnimationFrame(() =>
        this.renderRoot.querySelector<TextField>('.link-form sl-text-field')?.focus()
      );
    } else {
      this.#linkRange = undefined;

      // Back to the text after Escape, but not when the user clicked on something else.
      requestAnimationFrame(() => {
        const { activeElement } = this.getRootNode() as Document | ShadowRoot;

        if (!activeElement || activeElement === this || activeElement === document.body) {
          this.view?.focus();
        }
      });
    }
  }

  #onToolbarItemClick(item: ToolbarItem): void {
    if (!this.view) {
      return;
    }

    // A toggle button changes its own pressed state when clicked. Set it back to that of the text.
    this.requestUpdate();

    if (item.id === 'link') {
      const link = this.view.state.schema.marks.link;

      // On desktop, clicking an active link button removes the link; on touch the link sheet opens,
      // which has its own Remove link button.
      if (item.isActive?.(this.view.state) && link && !this.#dock.touch) {
        const { from, to } = getLinkRange(this.view.state, link);
        this.view.dispatch(this.view.state.tr.removeMark(from, to, link));
      } else {
        this.#openLink();
        return;
      }
    } else {
      item.command?.(this.view.state, this.view.dispatch, this.view);
    }

    this.view.focus();
  }

  /** Tab returns to the button that had focus last. */
  #onToolbarFocusin(event: FocusEvent): void {
    const path = event.composedPath(),
      item = this.#getToolbarElements().find(element => path.includes(element));

    if (item && item !== this.#toolbarStop) {
      this.#toolbarStop = item;
      this.#syncToolbarTabStop();
    }
  }

  #onToolbarKeydown(event: KeyboardEvent): void {
    // While the list of text styles is open, the keys are for that list.
    if ((event.target as Element).closest('sl-option, sl-listbox')) {
      return;
    }

    const items = this.#getToolbarElements(),
      current = items.findIndex(item => item.matches(':focus-within'));

    let next = -1;
    switch (event.key) {
      case 'ArrowRight':
        next = (current + 1) % items.length;
        break;
      case 'ArrowLeft':
        next = (current - 1 + items.length) % items.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      case 'Escape':
        event.preventDefault();
        this.view?.focus();
        return;
    }

    if (next > -1 && current > -1) {
      event.preventDefault();
      items[next].focus();
    }
  }

  #onToolbarMousedown(event: MouseEvent): void {
    // Keep the focus (and the caret) in the editor when a toolbar button is clicked.
    if ((event.target as Element).closest('sl-toggle-button, sl-button')) {
      event.preventDefault();
    }
  }

  #renderToolbar(state?: EditorState): TemplateResult {
    const disabled = this.#disabled,
      docked = this.#dock.docked;

    let groups = TOOLBAR_GROUPS.map(group =>
      this.#toolbarItems.filter(item => item.group === group)
    ).filter(items => items.length);

    if (docked) {
      groups = [
        this.#toolbarItems.filter(item => item.dockedFirst),
        ...groups.map(items => items.filter(item => !item.dockedFirst))
      ].filter(items => items.length);
    }

    // A phone has no Tab key, so with the caret in a list, the list and indent buttons come first
    // in the docked toolbar, where they're visible without scrolling.
    if (docked && state) {
      const lists = groups.find(items => items[0].group === 'lists');

      if (lists?.some(item => item.isActive?.(state))) {
        groups = [lists, ...groups.filter(items => items !== lists)];
      }
    }

    return html`
      <div
        @focusin=${this.#onToolbarFocusin}
        @keydown=${this.#onToolbarKeydown}
        @mousedown=${this.#onToolbarMousedown}
        aria-label=${msg('Formatting', { id: 'sl.richTextEditor.toolbar' })}
        part="toolbar"
        role="toolbar">
        <div class="items">
          ${
            // Opening the select would close the keyboard, so the docked toolbar leaves it out.
            !docked && this.#features.has('headings')
              ? html`
                  <sl-select
                    @sl-blur=${this.#stopInnerEvent}
                    @sl-focus=${this.#stopInnerEvent}
                    @sl-form-control=${this.#stopInnerEvent}
                    @sl-update-state=${this.#stopInnerEvent}
                    @sl-update-validity=${this.#stopInnerEvent}
                    @sl-validate=${this.#stopInnerEvent}
                    @sl-change=${this.#onBlockTypeChange}
                    .value=${live(state ? getBlockType(state) : 'p')}
                    ?disabled=${disabled || !state}
                    aria-label=${msg('Text style', { id: 'sl.richTextEditor.textStyle' })}
                    class="block-type"
                    data-toolbar-item>
                    <sl-option value="p"
                      >${msg('Paragraph', { id: 'sl.richTextEditor.paragraph' })}</sl-option
                    >
                    <sl-option value="h2"
                      >${msg('Heading 1', { id: 'sl.richTextEditor.heading1' })}</sl-option
                    >
                    <sl-option value="h3"
                      >${msg('Heading 2', { id: 'sl.richTextEditor.heading2' })}</sl-option
                    >
                    <sl-option value="h4"
                      >${msg('Heading 3', { id: 'sl.richTextEditor.heading3' })}</sl-option
                    >
                  </sl-select>
                  <hr aria-orientation="vertical" />
                `
              : nothing
          }
          ${groups.map(
            (items, index) => html`
              ${index > 0 ? html`<hr aria-orientation="vertical" />` : nothing}
              ${items.map(item => this.#renderToolbarItem(item, state, disabled))}
            `
          )}
          <slot @slotchange=${this.#syncToolbarTabStop} name="toolbar-end"></slot>
        </div>
        ${
          // iOS Safari shows its own Done button above the keyboard; elsewhere we add one.
          docked && !this.#dock.hasSystemKeyboardBar
            ? html`
                <sl-button
                  @click=${() => this.#content.blur()}
                  aria-label=${msg('Hide keyboard', { id: 'sl.richTextEditor.hideKeyboard' })}
                  class="pinned hide-keyboard"
                  fill="ghost">
                  <sl-icon name="far-keyboard-down"></sl-icon>
                </sl-button>
              `
            : nothing
        }
        ${
          docked && this.fullscreen
            ? html`
                <sl-button
                  @click=${() => void this.exitFullscreen()}
                  aria-label=${msg('Back to the form', { id: 'sl.richTextEditor.exitFullscreen' })}
                  class="pinned exit-fullscreen"
                  fill="ghost">
                  <sl-icon name="far-down-left-and-up-right-to-center"></sl-icon>
                </sl-button>
              `
            : nothing
        }
        ${
          docked && this.#canEnterFullscreen && !this.fullscreen
            ? html`
                <sl-button
                  @click=${() => void this.enterFullscreen()}
                  aria-label=${this.#fullscreenLabel}
                  class="pinned enter-fullscreen-docked"
                  fill="ghost">
                  <sl-icon name="far-up-right-and-down-left-from-center"></sl-icon>
                </sl-button>
              `
            : nothing
        }
      </div>
    `;
  }

  #renderToolbarItem(item: ToolbarItem, state: EditorState | undefined, disabled: boolean) {
    const enabled = !disabled && !!state && item.isEnabled(state),
      // Tooltips are for hover-capable devices; on touch the buttons keep their accessible name.
      tooltip = this.#dock.touch
        ? undefined
        : item.shortcut
          ? `${item.label} (${item.shortcut})`
          : item.label;

    if (item.toggle) {
      return html`
        <sl-toggle-button
          @click=${() => this.#onToolbarItemClick(item)}
          @sl-toggle=${this.#stopInnerEvent}
          ?disabled=${!enabled}
          .pressed=${live(!!state && !!item.isActive?.(state))}
          aria-label=${item.label}
          data-toolbar-item
          fill="outline"
          id=${`${this.#id}-${item.id}`}
          tooltip=${ifDefined(tooltip)}>
          <sl-icon name=${`far-${item.icon}`} slot="default"></sl-icon>
          <sl-icon name=${`fas-${item.icon}`} slot="pressed"></sl-icon>
        </sl-toggle-button>
      `;
    }

    return html`
      <sl-button
        @click=${() => this.#onToolbarItemClick(item)}
        ?disabled=${!enabled}
        aria-label=${item.label}
        data-toolbar-item
        fill="ghost"
        tooltip=${ifDefined(tooltip)}>
        <sl-icon name=${`far-${item.icon}`}></sl-icon>
      </sl-button>
    `;
  }

  /**
   * On touch devices links are added and edited in a bottom sheet with the link text and address,
   * instead of the popover; the dialog slides up from the bottom on small screens.
   */
  #renderLinkSheet(): TemplateResult {
    return html`
      <sl-dialog
        @sl-cancel=${this.#onLinkSheetCancel}
        @sl-close=${this.#stopInnerEvent}
        @sl-dialog-toggle=${this.#onLinkSheetToggle}
        class="link-sheet">
        <span slot="title">
          ${
            this.linkEditing
              ? msg('Edit link', { id: 'sl.richTextEditor.editLink' })
              : msg('Add link', { id: 'sl.richTextEditor.addLink' })
          }
        </span>
        <form
          @sl-blur=${this.#stopInnerEvent}
          @sl-change=${this.#stopInnerEvent}
          @sl-focus=${this.#stopInnerEvent}
          @sl-form-control=${this.#stopInnerEvent}
          @sl-form-field=${this.#stopInnerEvent}
          @sl-update-state=${this.#stopInnerEvent}
          @sl-update-validity=${this.#stopInnerEvent}
          @sl-validate=${this.#stopInnerEvent}
          @keydown=${this.#onLinkSheetKeydown}
          @submit=${this.#onLinkSheetSubmit}
          class="link-sheet-form">
          <sl-form-field .label=${msg('Text', { id: 'sl.richTextEditor.linkText' })}>
            <sl-text-field class="link-text"></sl-text-field>
          </sl-form-field>
          <sl-form-field .label=${msg('Web address', { id: 'sl.richTextEditor.webAddress' })}>
            <sl-text-field autofocus class="link-url" placeholder="https://">
              <input enterkeyhint="done" inputmode="url" slot="input" type="text" />
            </sl-text-field>
          </sl-form-field>
        </form>
        <!-- On phones the dialog puts these in its header, with Cancel as an ✕, and sets their fill -->
        <sl-button class="link-cancel" sl-dialog-cancel slot="primary-actions">
          ${msg('Cancel', { id: 'sl.richTextEditor.cancelLink' })}
        </sl-button>
        <sl-button
          @click=${this.#onLinkSheetSubmit}
          class="link-apply"
          slot="primary-actions"
          variant="primary">
          ${msg('Apply', { id: 'sl.richTextEditor.applyLink' })}
        </sl-button>
        ${
          this.linkEditing
            ? html`
                <sl-button
                  @click=${this.#onLinkSheetRemove}
                  class="link-remove"
                  slot="secondary-actions"
                  variant="danger">
                  ${msg('Remove link', { id: 'sl.richTextEditor.removeLink' })}
                </sl-button>
              `
            : nothing
        }
      </sl-dialog>
    `;
  }

  #renderLinkPopover(): TemplateResult {
    return html`
      <sl-popover
        anchor=${`${this.#id}-link`}
        position="bottom-start"
        @toggle=${this.#onLinkToggle}>
        <form @submit=${this.#onLinkSubmit} class="link-form">
          <sl-text-field
            @sl-blur=${this.#stopInnerEvent}
            @sl-focus=${this.#stopInnerEvent}
            @sl-form-control=${this.#stopInnerEvent}
            @sl-update-state=${this.#stopInnerEvent}
            @sl-update-validity=${this.#stopInnerEvent}
            @sl-validate=${this.#stopInnerEvent}
            .value=${this.linkHref}
            @sl-change=${this.#onLinkHrefChange}
            @keydown=${this.#onLinkKeydown}
            aria-label=${msg('Link address', { id: 'sl.richTextEditor.linkAddress' })}
            placeholder="https://">
            <input inputmode="url" slot="input" type="text" />
          </sl-text-field>
          <sl-button type="submit" variant="primary">
            ${msg('Apply', { id: 'sl.richTextEditor.applyLink' })}
          </sl-button>
        </form>
      </sl-popover>
    `;
  }

  /** Whether the editor can be opened full screen. */
  get #canEnterFullscreen(): boolean {
    return (this.allowFullscreen ?? this.#dock.touch) && this.#editable;
  }

  /** The label of the field, as `sl-form-field` or `aria-label` gives it. */
  get #fieldLabel(): string {
    const labelId = this.getAttribute('data-label-id'),
      root = this.getRootNode() as Document | ShadowRoot,
      label = labelId ? root.getElementById?.(labelId)?.textContent?.trim() : undefined;

    return label || this.getAttribute('aria-label') || '';
  }

  get #fullscreenLabel(): string {
    const label = this.#fieldLabel;

    return label
      ? msg(str`Edit ${label} full screen`, { id: 'sl.richTextEditor.enterFullscreenLabel' })
      : msg('Edit full screen', { id: 'sl.richTextEditor.enterFullscreen' });
  }

  /** Whether the editor is disabled, by itself or by the browser. */
  get #disabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  get #editable(): boolean {
    return !this.#disabled && !this.readonly;
  }

  /**
   * Lets the features complete the value that was set from code, so that it is still the same when
   * the editor starts over. Returns whether that changed anything.
   */
  #completeOriginalValue(): boolean {
    const features = this.#optInFeatures.filter(({ completeContent }) => completeContent);

    if (!this.#originalValue || !this.#editable || !features.length) {
      return false;
    }

    const template = parseHTML(this.#originalValue),
      before = template.innerHTML;

    features.forEach(feature => feature.completeContent?.(template.content));

    if (template.innerHTML === before) {
      return false;
    }

    this.#originalValue = template.innerHTML;

    return true;
  }

  /**
   * Whether the focus is in the editor. Not with `:focus-within`: in WebKit that doesn't match
   * after the text moves to the full-screen dialog, even though the text has focus.
   */
  #hasFocus(): boolean {
    return this.contains((this.getRootNode() as Document | ShadowRoot).activeElement);
  }

  /** Adds the styles for the text, including those of the features, to the root it is in. */
  #adoptContentStyles(): void {
    const root = this.getRootNode() as Document | ShadowRoot,
      sheets = [contentStyles, ...this.#optInFeatures.flatMap(({ styles }) => styles ?? [])],
      missing = sheets.filter(sheet => !root.adoptedStyleSheets?.includes(sheet));

    if (root.adoptedStyleSheets && missing.length) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, ...missing];
    }
  }

  #createState(schema: Schema<EditorNodes, EditorMarks>): EditorState {
    this.#history = this.#features.has('history') ? history() : undefined;

    // Sorting keeps the order of features with the same priority.
    const optIn = [...this.#optInFeatures]
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))
      .map(feature => ({ context: this.#createFeatureContext(schema, feature), feature }));

    return EditorState.create({
      schema,
      doc: createContentNode(schema, this.#originalValue ?? this.#value),
      plugins: [
        buildInputRules(
          schema,
          optIn.flatMap(({ context, feature }) => feature.inputRules?.(context) ?? [])
        ),
        ...(this.#history ? [this.#history] : []),
        ...optIn.flatMap(({ context, feature }) => [
          ...(feature.keymap ? [keymap(feature.keymap(context))] : []),
          ...(feature.plugins?.(context) ?? [])
        ]),
        keymap(buildListKeymap(schema)),
        keymap(this.#buildEditorKeymap(schema)),
        keymap(buildKeymap(schema)),
        keymap(baseKeymap),
        this.#placeholderPlugin(),
        ...(this.plugins || [])
      ]
    });
  }

  /** Without the changes the user made to another text, which would bring that text back. */
  #clearHistory(state: EditorState): EditorState {
    if (!this.#history || !(undoDepth(state) || redoDepth(state))) {
      return state;
    }

    const { plugins } = state;

    // A plugin starts over when it is added again; the others keep their state.
    return state
      .reconfigure({ plugins: plugins.filter(plugin => plugin !== this.#history) })
      .reconfigure({ plugins });
  }

  #createView(): void {
    this.#completeOriginalValue();

    const schema = buildSchema(this.#features, this.#optInFeatures),
      original = this.#originalValue,
      // oxlint-disable-next-line typescript/no-this-alias
      host = this,
      edited = this.#value !== this.#committedValue;

    this.#closeLink();
    this.view?.destroy();
    this.#content.replaceChildren();
    this.#statuses.clear();
    this.status = '';
    this.#toolbarItems = this.#buildToolbarItems(schema);

    this.view = new EditorView(
      { mount: this.#content },
      {
        state: this.#createState(schema),
        editable: () => this.#editable,
        markViews: this.#buildMarkViews(),
        nodeViews: this.#buildNodeViews(schema),
        handleDOMEvents: {
          focus: () => {
            this.#onFocus();
            return false;
          }
        },
        dispatchTransaction(tr) {
          // `this` is bound to the view instance.
          const view = this as unknown as EditorView,
            { doc } = view.state,
            edited = host.#value !== host.#committedValue,
            replacing = !!tr.getMeta(SET_HTML_META),
            editing = tr.docChanged && !replacing,
            { state, transactions } = view.state.applyTransaction(tr);

          view.updateState(replacing ? host.#clearHistory(state) : state);

          if (replacing) {
            host.#closeLink();
          } else {
            host.#mapLinkRange(transactions);
          }

          if (editing) {
            host.#originalValue = undefined;
          }

          // A plugin can add changes of its own, also when this transaction has none.
          if (doc !== view.state.doc) {
            host.#onDocChange();

            if (editing) {
              host.updateState({ dirty: true });
            } else if (!edited) {
              host.#committedValue = host.#value;
            }
          }

          host.revision++;
        }
      }
    );

    // Lets plugins complete the document, such as the ids of checklist items.
    this.view.dispatch(this.view.state.tr.setMeta('addToHistory', false));
    this.#content.id = `${this.#id}-content`;
    this.#syncContentAttributes();
    this.#onDocChange();
    this.#originalValue = original;

    // The schema may have normalized the HTML, which is not an edit by the user.
    if (!edited) {
      this.#committedValue = this.#value;
    }
  }

  #syncRows(): void {
    // Full screen has its own height, so many rows would only make an empty page scroll.
    if (this.rows && this.rows > 0 && !this.fullscreen) {
      this.#content.style.setProperty('--_sl-rich-text-editor-rows', this.rows.toString());
    } else {
      this.#content.style.removeProperty('--_sl-rich-text-editor-rows');
    }
  }

  #updateFeatures(): void {
    this.#features = resolveFeatures(this.features);
    this.#optInFeatures = getOptInFeatures(this.#features, this.features);

    this.#optInFeatures.forEach(({ icons = [], scopedElements = {} }) => {
      registerIcons(icons);

      for (const [name, element] of Object.entries(scopedElements)) {
        if (!this.registry?.get(name)) {
          this.registry?.define(name, element);
        }
      }
    });

    if (this.isConnected) {
      this.#adoptContentStyles();
    }

    // Rebuild the schema and re-read the current content with it; undo history restarts.
    if (this.hasUpdated && this.isConnected) {
      this.#createView();
    }
  }

  #createFeatureContext(
    schema: Schema,
    { defaults = {}, name }: EditorFeature
  ): EditorFeatureContext {
    return {
      editor: this,
      options: defaults,
      schema,
      // The elements end up in light DOM, but they keep the registry they are created with.
      createElement: name => (this.renderRoot as ShadowRoot).createElement(name),
      getDockedToolbar: () =>
        (this.#dock.docked && this.renderRoot.querySelector<HTMLElement>('[part="toolbar"]')) ||
        undefined,
      isDisabled: () => this.#disabled,
      isEditable: () => this.#editable,
      // This also makes the docked toolbar scroll the text clear of what the feature shows.
      setStatus: status => {
        this.#statuses.delete(name);

        if (status) {
          this.#statuses.set(name, status);
        }

        this.status = [...this.#statuses.values()].at(-1) ?? '';
        this.requestUpdate();
      }
    };
  }

  /**
   * A disabled editor has links that can't be used. They have no address then, so that a screen
   * reader can still read their text; `inert` would hide it.
   */
  #buildMarkViews(): EditorProps['markViews'] {
    if (!this.#disabled || !this.#features.has('link')) {
      return {};
    }

    return {
      link: (mark: Mark, _view, inline) => {
        const { contentDOM, dom } = DOMSerializer.renderSpec(
          document,
          mark.type.spec.toDOM!(mark, inline)
        );

        (dom as HTMLElement).removeAttribute('href');

        return { contentDOM, dom };
      }
    };
  }

  #buildNodeViews(schema: Schema): EditorProps['nodeViews'] {
    return Object.assign(
      {},
      ...this.#optInFeatures.map(feature =>
        feature.nodeViews?.(this.#createFeatureContext(schema, feature))
      )
    ) as EditorProps['nodeViews'];
  }

  #buildToolbarItems(schema: Schema): ToolbarItem[] {
    return buildToolbarItems(
      this.#features,
      schema,
      this.#labels,
      this.#optInFeatures.flatMap(
        feature => feature.toolbarItems?.(this.#createFeatureContext(schema, feature)) ?? []
      )
    );
  }

  /** Everything in the toolbar that can have focus, in the order it is shown. */
  #getToolbarElements(): HTMLElement[] {
    return Array.from(
      this.renderRoot.querySelectorAll<HTMLElement>(
        '[data-toolbar-item], slot[name="toolbar-end"], [part="toolbar"] > .pinned'
      )
    )
      .flatMap(element =>
        element instanceof HTMLSlotElement
          ? (element.assignedElements({ flatten: true }) as HTMLElement[])
          : element
      )
      .filter(element => !element.hasAttribute('disabled'));
  }

  #syncToolbarTabStop(): void {
    const items = this.#getToolbarElements(),
      stop = this.#toolbarStop && items.includes(this.#toolbarStop) ? this.#toolbarStop : items[0];

    items.forEach(item => {
      const tabIndex = item === stop ? 0 : -1,
        // A select has its button in light DOM, with its own tabindex.
        target = item instanceof Select ? (item.button as HTMLElement) : item;

      if (target.tabIndex !== tabIndex || !target.hasAttribute('tabindex')) {
        target.tabIndex = tabIndex;
      }
    });
  }

  /** Keyboard shortcuts that need the host, such as opening the link popover. */
  #buildEditorKeymap(schema: Schema): Record<string, (state: EditorState) => boolean> {
    const keys: Record<string, (state: EditorState) => boolean> = {
      // In a checklist, Shift+Tab changes the list, so there has to be another way to the toolbar.
      'Alt-F10': () => {
        const items = this.#getToolbarElements(),
          item = items.find(element => element === this.#toolbarStop) ?? items[0];

        item?.focus();

        return !!item;
      }
    };

    if (schema.marks.link) {
      keys['Mod-k'] = () => {
        this.#openLink();
        return true;
      };
    }

    return keys;
  }

  /** Shows the placeholder as a decoration, so it is never part of the value. */
  #placeholderPlugin(): Plugin {
    return new Plugin({
      props: {
        decorations: (state: EditorState) => {
          const { doc } = state,
            first = doc.firstChild;

          if (
            !this.placeholder ||
            doc.childCount !== 1 ||
            !first?.isTextblock ||
            first.content.size > 0
          ) {
            return null;
          }

          return DecorationSet.create(doc, [
            Decoration.node(0, first.nodeSize, {
              class: 'placeholder',
              'data-placeholder': this.placeholder
            })
          ]);
        }
      }
    });
  }

  get #labels() {
    return {
      bold: msg('Bold', { id: 'sl.richTextEditor.bold' }),
      italic: msg('Italic', { id: 'sl.richTextEditor.italic' }),
      underline: msg('Underline', { id: 'sl.richTextEditor.underline' }),
      strike: msg('Strikethrough', { id: 'sl.richTextEditor.strikethrough' }),
      link: msg('Link', { id: 'sl.richTextEditor.link' }),
      bulletList: msg('Bulleted list', { id: 'sl.richTextEditor.bulletList' }),
      orderedList: msg('Numbered list', { id: 'sl.richTextEditor.orderedList' }),
      outdent: msg('Decrease indent', { id: 'sl.richTextEditor.outdent' }),
      indent: msg('Increase indent', { id: 'sl.richTextEditor.indent' }),
      quote: msg('Quote', { id: 'sl.richTextEditor.quote' }),
      undo: msg('Undo', { id: 'sl.richTextEditor.undo' }),
      redo: msg('Redo', { id: 'sl.richTextEditor.redo' })
    };
  }

  /** Opens the link sheet on touch devices and the link popover elsewhere. */
  #openLink(): void {
    if (this.#dock.touch) {
      this.#openLinkSheet();
    } else {
      this.#openLinkPopover();
    }
  }

  #openLinkPopover(): void {
    const view = this.view,
      link = view?.state.schema.marks.link;

    if (!view || !link || !this.linkPopover) {
      return;
    }

    const { from, href, to } = getLinkRange(view.state, link);
    this.#linkRange = { from, to };
    this.linkHref = href;
    this.linkPopover.showPopover();
  }

  #openLinkSheet(): void {
    const view = this.view,
      link = view?.state.schema.marks.link,
      sheet = this.renderRoot.querySelector<Dialog>('sl-dialog.link-sheet');

    if (!view || !link || !sheet) {
      return;
    }

    const { from, href, to } = getLinkRange(view.state, link);

    this.#linkRange = { from, to };
    this.linkEditing = !!linkRangeAt(view.state.selection.$from, link);
    this.linkHref = href;
    this.linkText = view.state.doc.textBetween(from, to, ' ');

    // Not in the template, since that wouldn't replace what was typed before the sheet was cancelled.
    sheet.querySelector<TextField>('.link-text')!.value = this.linkText;
    sheet.querySelector<TextField>('.link-url')!.value = this.linkHref;

    sheet.showModal();
  }

  /** Closes the link popover or link sheet, because the text it is for is gone. */
  #closeLink(): void {
    if (this.#linkRange) {
      this.#closeLinkSheet();
      this.linkPopover?.hidePopover();
    }
  }

  /** Keeps the link popover and link sheet on the same text while other text changes. */
  #mapLinkRange(transactions: readonly Transaction[]): void {
    transactions.forEach(({ mapping }) => {
      if (this.#linkRange) {
        const from = mapping.map(this.#linkRange.from, 1);

        this.#linkRange = { from, to: Math.max(from, mapping.map(this.#linkRange.to, -1)) };
      }
    });
  }

  #closeLinkSheet(): void {
    // Without a range, a second tap while the sheet animates out does nothing.
    this.#linkRange = undefined;
    this.renderRoot.querySelector<Dialog>('sl-dialog.link-sheet')?.close();
  }

  /**
   * The toolbar's select and the link field are form controls themselves. Keep their form events
   * inside the editor, so a surrounding `<sl-form>` only sees the editor.
   */
  #stopInnerEvent(event: Event): void {
    event.stopPropagation();
  }

  #syncContentAttributes(): void {
    const content = this.#content,
      set = (name: string, value?: string | null): void => {
        if (value) {
          content.setAttribute(name, value);
        } else {
          content.removeAttribute(name);
        }
      };

    // Read-only text has no caret, so in a text box a screen reader can't read it line by line. As a
    // group it reads like the rest of the page, with its headings, links and checkboxes.
    const group = this.readonly && !this.#disabled;

    set('role', group ? 'group' : 'textbox');
    // Read-only text has to be reachable as well. Editable text already is.
    set('tabindex', group ? '0' : null);
    set('aria-multiline', group ? null : 'true');
    set('aria-labelledby', this.getAttribute('data-label-id'));
    set('aria-label', this.getAttribute('aria-label'));
    set('aria-describedby', this.getAttribute('aria-describedby'));
    set('aria-required', this.required && !group ? 'true' : null);
    set('aria-readonly', this.readonly && !group ? 'true' : null);
    set('aria-disabled', this.#disabled ? 'true' : null);
    set('aria-invalid', this.showValidity === 'invalid' && !group ? 'true' : null);
    set('aria-placeholder', group ? null : this.placeholder);
    set('autocapitalize', 'sentences');
    set('enterkeyhint', 'enter');
    content.spellcheck = true;
  }

  #updateValueAndValidity(): void {
    this.elementInternals.setFormValue(this.#value);
    this.updateValidity();
  }
}
