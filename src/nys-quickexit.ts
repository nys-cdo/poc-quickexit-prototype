import { LitElement, html } from "lit";
import styles from "./nys-quickexit.styles";
import {
  QUICKEXIT_ICON_LIBRARY,
  registerQuickexitIcons,
} from "./quickexit-icons";

registerQuickexitIcons();

/** Neutral name, so the cookie doesn't reveal what it's for. */
const COOKIE_NAME = "nysds_ui";
const SHIFT_PRESSES = 3;
const SHIFT_WINDOW_MS = 5000;
const DEFAULT_REDIRECT_URL = "https://ny.gov";
const DEFAULT_NEW_TAB_URL = "https://weather.com";
const COVER_ID = "nys-quickexit-cover";

/** Only one instance on the page listens for the Shift shortcut. */
const instances = new Set<NysQuickexit>();
let exiting = false;

function hasDismissCookie(): boolean {
  return document.cookie
    .split(";")
    .some((part) => part.trim() === `${COOKIE_NAME}=1`);
}

/** Session cookie: it clears when the browser closes, leaving no lasting trace. */
function setDismissCookie() {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_NAME}=1; path=/; SameSite=Strict${secure}`;
}

/** Allows only http and https URLs, so an attribute can't run script. */
function safeUrl(value: string, fallback: string): string {
  try {
    const url = new URL(value, location.href);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    // Fall through to the fallback.
  }
  return fallback;
}

function hostname(value: string): string {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value;
  }
}

/**
 * Quick exit for sites that people may need to leave fast, such as domestic
 * violence, reproductive health, and legal aid services.
 *
 * Selecting the button covers the page, opens `newTabUrl` in a new tab, and
 * replaces the current page with `redirectUrl`, so the browser's Back button
 * doesn't return to it. Pressing Shift 3 times replaces the current page with
 * `newTabUrl` instead, because browsers block new tabs opened from a key
 * press like Shift.
 *
 * The component doesn't log, track, or dispatch events about its use.
 *
 * @slot - Replaces the default "What is this?" instructions.
 *
 * @cssprop --nys-quickexit-sticky-top - Distance from the top of the viewport
 *   for the pinned button. Raise it if the site has a fixed header.
 * @cssprop --nys-quickexit-z-index - Stacking order of the pinned button.
 */
export class NysQuickexit extends LitElement {
  static styles = styles;

  static properties = {
    redirectUrl: { type: String },
    newTabUrl: { type: String },
    label: { type: String },
    expanded: { type: Boolean, reflect: true },
    _stuck: { state: true },
    _announcement: { state: true },
  };

  /** Safe page that replaces the current one. Use a site that looks ordinary. */
  declare redirectUrl: string;
  /** Neutral page that opens in a new tab. Avoid obvious choices like a search engine. */
  declare newTabUrl: string;
  /** Visible button label. */
  declare label: string;
  /** Whether the "What is this?" panel is open. Defaults to open on a first visit. */
  declare expanded: boolean;
  declare _stuck: boolean;
  declare _announcement: string;

  private _shiftCount = 0;
  private _shiftTimer?: number;
  private _observer?: IntersectionObserver;

  constructor() {
    super();
    this.redirectUrl = DEFAULT_REDIRECT_URL;
    this.newTabUrl = DEFAULT_NEW_TAB_URL;
    this.label = "Quick exit";
    this.expanded = !hasDismissCookie();
    this._stuck = false;
    this._announcement = "";
  }

  connectedCallback() {
    super.connectedCallback();
    instances.add(this);
    window.addEventListener("keydown", this._onKeydown);
    window.addEventListener("pageshow", this._onPageshow);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    instances.delete(this);
    window.removeEventListener("keydown", this._onKeydown);
    window.removeEventListener("pageshow", this._onPageshow);
    this._observer?.disconnect();
    window.clearTimeout(this._shiftTimer);
  }

  firstUpdated() {
    const slot = this.renderRoot.querySelector(".exit-slot");
    if (!slot) return;
    // Pin the button the moment its top reaches the pinned position, so it
    // hands off from the bar to the viewport without a jump. The slot keeps
    // the button's size while it's pinned, so it stays the thing to watch.
    const top = this._stickyTopPx();
    this._observer = new IntersectionObserver(
      ([entry]) => {
        const rootTop = entry.rootBounds?.top ?? top;
        const stuck =
          entry.intersectionRatio < 1 &&
          entry.boundingClientRect.top < rootTop;
        if (stuck !== this._stuck) this._setStuck(stuck);
      },
      { rootMargin: `${-top}px 0px 0px 0px`, threshold: 1 },
    );
    this._observer.observe(slot);
  }

  /** The pinned top offset in pixels, from --nys-quickexit-sticky-top. */
  private _stickyTopPx(): number {
    const value = getComputedStyle(this)
      .getPropertyValue("--_quickexit-sticky-top")
      .trim();
    const amount = parseFloat(value);
    if (Number.isNaN(amount)) return 0;
    if (value.endsWith("rem")) {
      return amount * parseFloat(getComputedStyle(document.documentElement).fontSize);
    }
    return amount;
  }

  // ---- Exit ----

  /**
   * Leaves the site. A new tab opens only while the page has a fresh user
   * gesture, such as a click; otherwise this tab goes to the neutral page.
   */
  exit() {
    this._leave(navigator.userActivation?.isActive ?? false);
  }

  /** Runs synchronously, so the exit starts at once. */
  private _leave(canOpenTab: boolean) {
    if (exiting) return;
    exiting = true;

    const redirectUrl = safeUrl(this.redirectUrl, DEFAULT_REDIRECT_URL);
    const newTabUrl = this.newTabUrl
      ? safeUrl(this.newTabUrl, DEFAULT_NEW_TAB_URL)
      : "";
    // Browsers block a new tab that isn't opened from a click or tap, and
    // Chrome and Firefox don't count a Shift press as one. A blocked tab
    // leaves a visible popup notice, so without a click, this tab goes to
    // the neutral page itself.
    const openTab = newTabUrl !== "" && canOpenTab;
    const destination = newTabUrl && !openTab ? newTabUrl : redirectUrl;

    // 1. Hide the page right away, while the next page loads.
    this._coverPage(hostname(destination));

    // 2. Don't tell the next sites which page the person came from.
    this._dropReferrer();

    // 3. Open the neutral tab. "noopener" keeps it from reaching this page.
    if (openTab) {
      window.open(newTabUrl, "_blank", "noopener,noreferrer");
    }

    // 4. Drop any "Leave site?" prompt set through the onbeforeunload
    //    property. Listeners added with addEventListener can't be removed
    //    from here, so pages with Quick exit shouldn't use them.
    window.onbeforeunload = null;

    // 5. Replace this page's history entry, so Back doesn't return here.
    window.location.replace(destination);
  }

  private _coverPage(title: string) {
    document.title = title;
    if (document.getElementById(COVER_ID)) return;
    const cover = document.createElement("div");
    cover.id = COVER_ID;
    cover.setAttribute("aria-hidden", "true");
    cover.style.cssText = [
      "position: fixed",
      "inset: 0",
      "z-index: 2147483647",
      "background: var(--nys-color-surface, Canvas)",
    ].join(";");
    document.body.append(cover);
  }

  private _dropReferrer() {
    const meta = document.createElement("meta");
    meta.name = "referrer";
    meta.content = "no-referrer";
    document.head.append(meta);
  }

  /** Clears the cover if the browser restores this page from its cache. */
  private _onPageshow = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    exiting = false;
    document.getElementById(COVER_ID)?.remove();
  };

  private _onExitClick(event: Event) {
    // Keep the interaction from reaching page-level listeners, like analytics.
    event.stopPropagation();
    this._leave(true);
  }

  // ---- Shift shortcut ----

  private _ownsShortcut(): boolean {
    return instances.values().next().value === this;
  }

  private _onKeydown = (event: KeyboardEvent) => {
    if (!this._ownsShortcut()) return;

    const isPlainShift =
      event.key === "Shift" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey;

    if (!isPlainShift) {
      this._resetShift();
      return;
    }
    if (event.repeat) return;

    this._shiftCount += 1;
    window.clearTimeout(this._shiftTimer);

    if (this._shiftCount >= SHIFT_PRESSES) {
      this._resetShift();
      this._announcement = "Leaving this site.";
      this._leave(false);
      return;
    }

    // Stay quiet after the first press, so typing a capital letter
    // doesn't trigger an announcement.
    const remaining = SHIFT_PRESSES - this._shiftCount;
    if (this._shiftCount > 1) {
      this._announcement = `Shift, press ${remaining} more ${
        remaining === 1 ? "time" : "times"
      } to leave this site.`;
    }
    this._shiftTimer = window.setTimeout(
      () => this._resetShift(),
      SHIFT_WINDOW_MS,
    );
  };

  private _resetShift() {
    if (this._shiftCount === 0) return;
    this._shiftCount = 0;
    this._announcement = "";
    window.clearTimeout(this._shiftTimer);
  }

  // ---- Pinned button ----

  private _setStuck(stuck: boolean) {
    const slot = this.renderRoot.querySelector<HTMLElement>(".exit-slot");
    const button = this.renderRoot.querySelector<HTMLElement>(".exit");
    if (slot && button) {
      if (stuck) {
        const { width, height } = button.getBoundingClientRect();
        slot.style.width = `${width}px`;
        slot.style.height = `${height}px`;
      } else {
        slot.style.removeProperty("width");
        slot.style.removeProperty("height");
      }
    }
    this._stuck = stuck;
  }

  // ---- Panel ----

  private _onToggle(event: Event) {
    event.stopPropagation();
    this.expanded = !this.expanded;
    if (!this.expanded) setDismissCookie();
  }

  private async _onClose(event: Event) {
    event.stopPropagation();
    this.expanded = false;
    setDismissCookie();
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>(".toggle")?.focus();
  }

  private _stop(event: Event) {
    event.stopPropagation();
  }

  /** Default "What is this?" content. Slot your own columns to replace it. */
  private _renderInstructions(redirectHost: string, newTabHost: string) {
    return html`
      <div class="column">
        <p class="column-title">Leave this site fast</p>
        <p>
          Select <strong>${this.label}</strong> or press
          <strong>Shift</strong> 3 times. You'll go to
          ${newTabHost || redirectHost} right away, and Back won't bring you
          here.
        </p>
      </div>
      <div class="column">
        <p class="column-title">Your history isn't erased</p>
        <p>
          Someone with access to this device may see your activity. Use a
          private window or a safer device, and clear your history.
          <a href="https://www.techsafety.org/">Learn about technology safety</a>
        </p>
      </div>
    `;
  }

  render() {
    const redirectHost = hostname(
      safeUrl(this.redirectUrl, DEFAULT_REDIRECT_URL),
    );
    const newTabHost = this.newTabUrl
      ? hostname(safeUrl(this.newTabUrl, DEFAULT_NEW_TAB_URL))
      : "";

    return html`
      <section
        class="quickexit"
        aria-label="Quick exit"
        @click=${this._stop}
      >
        <div class="inner bar">
          <div class="info">
            <nys-icon
              library=${QUICKEXIT_ICON_LIBRARY}
              name="exit"
              size="24"
            ></nys-icon>
            <div class="info-text">
              <p class="title">Safely hide site visit</p>
              <!-- Native button: nys-button's text variant has no size
                   small enough to match "Here's how you know". -->
              <button
                class="toggle"
                type="button"
                aria-expanded=${this.expanded ? "true" : "false"}
                aria-controls="panel"
                @click=${this._onToggle}
              >
                <span class="toggle-text">What is this?</span>
                <nys-icon
                  name=${this.expanded ? "chevron_up" : "chevron_down"}
                  size="12"
                ></nys-icon>
              </button>
            </div>
          </div>
          <div class="action">
            <p class="hint">
              To leave quickly, select ${this.label}<br />
              or press <kbd>Shift</kbd> 3 times.
            </p>
            <div class="exit-slot ${this._stuck ? "stuck" : ""}">
              <nys-button
                class="exit"
                label=${this.label}
                ariaDescription="Leaves this site right away. You can also press Shift 3 times."
                @nys-click=${this._onExitClick}
              ></nys-button>
            </div>
          </div>
        </div>

        <div class="panel" id="panel" ?hidden=${!this.expanded}>
          <div class="inner panel-body">
            <div class="panel-content">
              <slot>${this._renderInstructions(redirectHost, newTabHost)}</slot>
            </div>
            <nys-button
              class="panel-close"
              circle
              icon="close"
              variant="ghost"
              size="sm"
              label="Close"
              ariaDescription="Hides the Quick exit instructions."
              @nys-click=${this._onClose}
            ></nys-button>
          </div>
        </div>

        <div class="sr-only" aria-live="polite">${this._announcement}</div>
      </section>
    `;
  }
}

if (!customElements.get("nys-quickexit")) {
  customElements.define("nys-quickexit", NysQuickexit);
}

declare global {
  interface HTMLElementTagNameMap {
    "nys-quickexit": NysQuickexit;
  }
}
