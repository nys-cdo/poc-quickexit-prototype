# nys-quickexit (proof of concept)

`<nys-quickexit>` is a quick exit bar for sites that people may need to leave
fast, such as domestic violence, reproductive health, and legal aid services.
It's a Lit web component styled with NYSDS tokens, and it uses
`nys-button` and `nys-icon` from `@nysds/components`.

## Run it

```bash
npm install
npm run dev        # test page at http://localhost:5173
npm run build      # type-check and build to dist/
```

## Usage

Place it after `nys-globalheader` and before `<main>`:

```html
<nys-unavheader></nys-unavheader>
<nys-globalheader appName="OVS Compass"></nys-globalheader>
<nys-quickexit
  redirectUrl="https://ny.gov"
  newTabUrl="https://weather.com"
></nys-quickexit>
<main id="main-content">…</main>
```

### Properties

| Attribute     | Default               | Description |
| ------------- | --------------------- | ----------- |
| `redirectUrl` | `https://ny.gov`      | Page that replaces the current one. |
| `newTabUrl`   | `https://weather.com` | Neutral page. A click opens it in a new tab, and Shift 3 times opens it in place of the current page. Set it to an empty string to skip it. Avoid obvious choices, such as a search engine. |
| `label`       | `Quick exit`          | Visible button label. |
| `expanded`    | Open on a first visit | Whether the "What is this?" panel is open. |

Only `http` and `https` URLs are accepted. Any other value falls back to the
default.

### Slot

The default slot replaces the two "What is this?" columns. Each slotted
element becomes one column, so slot one or two elements. Use it to add a
hotline number or audience-specific guidance.

### CSS custom properties

| Property                     | Description |
| ---------------------------- | ----------- |
| `--nys-quickexit-sticky-top` | Distance from the top of the viewport for the pinned button. Raise it if the site has a fixed header. |
| `--nys-quickexit-z-index`    | Stacking order of the pinned button. Default `500`. |

## Behavior

### Leaving the site

You can select **Quick exit**, or press **Shift** 3 times within 5 seconds.
Any other key resets the count, and holding Shift counts once. The component
then does the following:

1. Covers the page and changes the tab title to the destination's host name.
1. Adds `<meta name="referrer" content="no-referrer">`, so neither destination
   learns which page the person came from.
1. After a click or tap, opens `newTabUrl` in a new tab with
   `noopener,noreferrer`.
1. Clears `window.onbeforeunload`, so a "Leave site?" prompt can't stop the
   exit.
1. Calls `location.replace()`, so the Back button skips this page. After a
   click, the page goes to `redirectUrl`. After Shift 3 times, it goes to
   `newTabUrl` instead.

The Shift shortcut doesn't open a tab because browsers only allow new tabs
from a click, tap, or similar gesture. Chrome and Firefox don't count a Shift
press as one, so the tab would be blocked and the browser would show a popup
notice, which leaves a visible trace. The `exit()` method opens a tab only
when `navigator.userActivation.isActive` is true.

The button keeps the native `<button>` role from `nys-button`. A screen reader
hears "Quick exit" plus the description "Leaves this site right away. You can
also press Shift 3 times." After the second Shift press, a polite live region
announces "Shift, press 1 more time to leave this site." The first press stays
quiet, so typing a capital letter doesn't trigger an announcement.

### Pinned button

When the bar scrolls out of view, the button pins to the top-right corner of
the viewport and lines up with the content edge on wide screens. It returns to
the bar when the bar scrolls back into view.

### "What is this?" panel

The panel opens downward and follows the compact layout of the "Here's how
you know" panel in `nys-unavheader`: two columns from 40em up, each with a bold
title and a short paragraph, plus a circle close button in the top-right
corner, on a white `--nys-color-surface` background. The columns stack on
smaller screens. The panel is open on a
first visit. When the person closes it, the
component sets a session cookie, `nysds_ui=1`, so the panel stays closed for
the rest of that browser session. The cookie has a neutral name and clears when
the browser closes, so it leaves no lasting trace.

### Privacy

- The component doesn't log, track, or dispatch events about its use. It also
  stops `click` and `nys-click` events at its boundary, so page-level
  analytics listeners don't see them.
- It sends no network requests of its own.
- It hides itself when the page prints.

## Reading level

All text that people see or hear is written at a grade 7 reading level or
lower (a Flesch-Kincaid grade score under 8). The highest score is the "Your
history isn't erased" column, at 7.4.

| Text | Grade |
|---|---|
| Bar title and hint | 3.7 |
| "Leave this site fast" column | 1.0 |
| "Your history isn't erased" column | 7.4 |
| Button and close descriptions | 0.5 and 5.2 |
| Shift announcement | Under 1 |
| Test page prototype alert | 6.6 |

If you slot your own instructions, keep them under grade 8 too.

## Limits

- **Browsers can't delete history.** Quick exit replaces only the current
  page's history entry. Earlier pages on the site stay in history, and the
  panel tells people so. For deeper protection, a site can open every internal
  link with `location.replace`, so the whole visit uses one history entry.
- **`beforeunload` listeners.** The component clears
  `window.onbeforeunload`, but it can't remove listeners added with
  `addEventListener("beforeunload", …)`. Don't use those on pages with
  Quick exit.
- **No new tab from the Shift shortcut.** Browsers block new tabs that a key
  press like Shift opens, so the shortcut sends the current tab to the neutral
  page instead. Selecting the button with Enter or Space still opens a tab,
  because the browser treats that as a click.

## Test results

These checks ran in headless Chrome against the test page at 1512 × 982 and
320 × 568:

- The panel opens on a first visit. Close sets the cookie, returns focus to
  "What is this?", and the panel stays closed after a reload.
- The button pins when the bar scrolls away and unpins when it returns.
- A click opens weather.com in a new tab and replaces the page with ny.gov.
  Shift 3 times opens no tab and replaces the page with weather.com. In both
  cases, Back returns to the previous site page, not the page the person left,
  and the request carries no `Referer` header.
- Typing capital letters and holding Shift don't trigger an exit.
- axe-core (WCAG 2.0, 2.1, and 2.2 A and AA, plus best practices) reports no
  violations in `nys-quickexit`.
- The Quick exit button is 48px tall at every width. Text on the yellow
  button has a contrast ratio of at least 8.3:1 in every state: 11.4:1 at rest,
  12.6:1 on hover (yellow-300), and 8.3:1 pressed (yellow-500).

## Manual checks still needed

- In Chrome, Firefox, and Safari without automation, select the button and
  confirm that weather.com opens in a new tab with no popup notice. Press
  Shift 3 times and confirm that the page becomes weather.com.
- Test with VoiceOver, NVDA, and JAWS, including the Shift count announcement.
- Test Windows High Contrast mode. Headless Chrome ignored the forced-colors
  emulation.
- Test on a real phone, including the pinned button over form fields.

## NYSDS gaps

Logged from this build with `@nysds/components` 1.24.2:

| Gap | What the MCP says | What happens | Issue |
| --- | --- | --- | --- |
| No exit icon | The icons guide lists 82 names, with no exit or logout icon. | `src/quickexit-icons.ts` registers a one-icon library with Material Symbols "logout". | None found. The Quick Exit spike, ITS-HCD/nysds#820, notes that the icon still needs design. |
| No small text-button size | `nys-button` exposes only color properties, and `size` sets height, not type size. | The text variant renders larger than "Here's how you know" in `nys-unavheader`. The "What is this?" toggle is a native `<button>` styled with NYSDS link tokens at `--nys-font-size-ui-sm`. | None found |
| `ariaControls` can't cross shadow roots | `nys-button` says to pair `ariaExpanded` with `ariaControls`. | The ID can't resolve from inside `nys-button`'s shadow root. The native toggle avoids this, because it shares a shadow root with the panel. | ITS-HCD/nysds#1958 (open) |
| Content max width default | `--nys-max-width--content` overrides the header and footer width. Its default isn't documented, and no token exists. | The bar uses that variable with an `80rem` fallback, which matches the Figma frame and the rendered header. | None found |
| Button border ignores hover and active properties | `nys-button` documents `--nys-button-border-color--hover` and `--nys-button-border-color--active`. | On the filled variant, the fill changes on hover and press, but the border stays at `--nys-button-border-color`. The component sets the base border color from the host's `:hover` and `:active` states instead. | None found |
| No breakpoint tokens | The utility guide gives breakpoints in `em`, with no tokens. | Media queries use the `em` values directly. | None found |
| `<footer>` wrapper nests landmarks | The page-structure guide wraps `nys-globalfooter` and `nys-unavfooter` in `<footer>`. | Each footer renders its own `contentinfo`, so axe reports `landmark-contentinfo-is-top-level` and `landmark-no-duplicate-contentinfo`. | Related: ITS-HCD/nysds#1795 (closed) |
| `nys-step` name mismatch | Each step's `aria-label` is "Label, step N". | axe reports `label-content-name-mismatch` on the desktop step button. The visible text starts with the number. | None found |
| `nys-step` future steps | Future steps render as plain rows. | axe reports `aria-prohibited-attr` on future steps in the compact view. | ITS-HCD/nysds#1991 (open) |

## Files

- `src/nys-quickexit.ts`: the component
- `src/nys-quickexit.styles.ts`: styles, all from NYSDS tokens
- `src/quickexit-icons.ts`: exit icon library (temporary)
- `src/main.ts`: loads NYSDS styles, NYSDS components, and Quick exit
- `src/page.css`: test page layout, with the stepper pattern from
  renew.ny.gov-web
- `index.html`: test page that follows the NYSDS page-structure guide. Main
  uses the site's 80rem content width (`--nys-max-width--content`). On
  desktop, the stepper's content starts at the nav's left edge and the form
  ends at the header's right edge. A `::before` layer runs the stepper's grey
  to the window edge and down to the footer. Below 64em the stepper becomes a
  full-width band above the form.
