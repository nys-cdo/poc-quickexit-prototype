import { css } from "lit";

/*
 * Every color, space, and type value comes from an NYSDS token.
 * Breakpoints match the NYSDS utility breakpoints (40em tablet) and the
 * nys-grid-container side padding steps (48em and 80em), because CSS
 * custom properties can't be used inside media queries.
 */
export default css`
  :host {
    display: block;
    font-family: var(--nys-font-family-ui);
    color: var(--nys-color-text);
    /* Public hooks. */
    --_quickexit-max-width: var(--nys-max-width--content, 80rem);
    --_quickexit-gutter: var(--nys-space-250);
    --_quickexit-sticky-top: var(--nys-quickexit-sticky-top, var(--nys-space-150));
    --_quickexit-z-index: var(--nys-quickexit-z-index, 500);
  }

  :host([hidden]) {
    display: none;
  }

  * {
    box-sizing: border-box;
  }

  .quickexit {
    background-color: var(--nys-color-surface-raised);
    border-bottom: var(--nys-border-width-sm) solid var(--nys-color-neutral-100);
  }

  /* The max width applies to the content, as in the NYSDS headers. */
  .inner {
    box-sizing: content-box;
    max-width: var(--_quickexit-max-width);
    margin-inline: auto;
    padding-inline: var(--_quickexit-gutter);
  }

  /* ---- Bar ---- */

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nys-space-200);
    padding-block: var(--nys-space-100);
  }

  .info {
    display: flex;
    align-items: center;
    gap: var(--nys-space-150);
    min-width: 0;
  }

  .info > nys-icon {
    display: none;
    flex: none;
    color: var(--nys-color-ink);
  }

  .info-text {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .title {
    margin: 0;
    font-size: var(--nys-font-size-ui-sm);
    line-height: var(--nys-font-lineheight-ui-sm);
    font-weight: var(--nys-font-weight-semibold);
  }

  /* Same size and link styling as "Here's how you know" in nys-unavheader. */
  .toggle {
    display: inline-flex;
    align-items: center;
    gap: var(--nys-space-50);
    min-height: var(--nys-space-300);
    padding: 0;
    border: 0;
    background: none;
    color: var(--nys-color-link);
    font-family: var(--nys-font-family-ui);
    font-size: var(--nys-font-size-ui-sm);
    line-height: var(--nys-font-lineheight-ui-sm);
    font-weight: var(--nys-font-weight-regular);
    cursor: pointer;
  }

  /* The chevron follows the link color in every state. */
  .toggle nys-icon {
    color: inherit;
  }

  .toggle-text {
    text-decoration: underline;
    text-decoration-thickness: var(--nys-font-decoration-thickness-regular);
  }

  .toggle:hover {
    color: var(--nys-color-link-strong);
  }

  .toggle:hover .toggle-text {
    text-decoration-thickness: var(--nys-font-decoration-thickness-strong);
  }

  .toggle:active {
    color: var(--nys-color-link-strongest);
  }

  .toggle:focus-visible {
    outline: var(--nys-border-width-md) solid var(--nys-color-focus);
    outline-offset: var(--nys-space-2px);
    border-radius: var(--nys-radius-sm);
  }

  .action {
    display: flex;
    align-items: center;
    gap: var(--nys-space-200);
    flex: none;
  }

  .hint {
    display: none;
    margin: 0;
    font-size: var(--nys-font-size-ui-sm);
    line-height: var(--nys-font-lineheight-ui-sm);
    text-align: end;
  }

  kbd {
    font-family: inherit;
    font-weight: var(--nys-font-weight-bold);
  }

  /*
   * ---- Quick exit button: NYSDS button color overrides ----
   * Hover lightens one step and press darkens one step, so the label keeps
   * high contrast in every state: 11.4:1 at rest, 12.6:1 on hover, and
   * 8.3:1 pressed.
   */

  .exit {
    --nys-button-color: var(--nys-color-text);
    --nys-button-color--hover: var(--nys-color-text);
    --nys-button-color--active: var(--nys-color-text);
    --nys-button-background-color: var(--nys-color-accent);
    --nys-button-background-color--hover: var(--nys-color-yellow-300);
    --nys-button-background-color--active: var(--nys-color-yellow-500);
    --nys-button-border-color: var(--nys-color-accent);
    --nys-button-border-color--hover: var(--nys-color-yellow-300);
    --nys-button-border-color--active: var(--nys-color-yellow-500);
  }

  /*
   * nys-button 1.24.2 ignores --nys-button-border-color--hover and --active
   * on the filled variant: the fill darkens but the border stays yellow-400.
   * Setting the base border color from the host's state keeps them in step.
   * Logged as an NYSDS gap.
   */
  .exit:hover {
    --nys-button-border-color: var(--nys-color-yellow-300);
  }

  .exit:active {
    --nys-button-border-color: var(--nys-color-yellow-500);
  }

  /*
   * When the bar scrolls out of view, the button pins to the top of the
   * viewport. The slot keeps the button's size so the bar doesn't reflow.
   */
  .exit-slot.stuck .exit {
    position: fixed;
    top: var(--_quickexit-sticky-top);
    /* Line up with the content edge on wide screens. */
    right: max(
      var(--_quickexit-gutter),
      calc((100vw - var(--_quickexit-max-width)) / 2)
    );
    z-index: var(--_quickexit-z-index);
  }

  /* ---- "What is this?" panel ---- */

  .panel {
    background-color: var(--nys-color-surface);
    border-top: var(--nys-border-width-sm) solid var(--nys-color-neutral-100);
  }

  .panel[hidden] {
    display: none;
  }

  /* Compact two-column explainer, like the nys-unavheader trust panel. */
  .panel-body {
    display: flex;
    align-items: flex-start;
    gap: var(--nys-space-200);
    padding-block: var(--nys-space-400);
  }

  .panel-content {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: var(--nys-space-300);
  }

  .panel-close {
    flex: none;
  }

  .column nys-icon {
    color: var(--nys-color-ink);
  }

  .column-title {
    margin: var(--nys-space-150) 0 var(--nys-space-100);
    font-family: var(--nys-font-family-ui);
    font-size: var(--nys-font-size-ui-md);
    line-height: var(--nys-font-lineheight-ui-md);
    font-weight: var(--nys-font-weight-bold);
  }

  .column p:not(.column-title),
  .panel-content ::slotted(*) {
    margin: 0;
    font-family: var(--nys-font-family-body);
    font-size: var(--nys-font-size-body-md);
    line-height: var(--nys-font-lineheight-body-md);
  }

  .column a {
    color: var(--nys-color-link);
    text-decoration-thickness: var(--nys-font-decoration-thickness-regular);
  }

  .column a:hover {
    color: var(--nys-color-link-strong);
    text-decoration-thickness: var(--nys-font-decoration-thickness-strong);
  }

  .column a:active {
    color: var(--nys-color-link-strongest);
  }

  .column a:focus-visible {
    outline: var(--nys-border-width-md) solid var(--nys-color-focus);
    outline-offset: var(--nys-space-2px);
  }

  /* ---- Screen reader only ---- */

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  /* ---- Responsive ---- */

  /* Tablet and up (NYSDS nys-tablet breakpoint). */
  @media (min-width: 40em) {
    .hint,
    .info > nys-icon {
      display: block;
    }

    .panel-content {
      grid-template-columns: 1fr 1fr;
      column-gap: var(--nys-space-800);
    }
  }

  /* nys-grid-container side padding steps. */
  @media (min-width: 48em) {
    :host {
      --_quickexit-gutter: var(--nys-space-400);
    }
  }

  @media (min-width: 80em) {
    :host {
      --_quickexit-gutter: var(--nys-space-800);
    }
  }

  @media print {
    :host {
      display: none;
    }
  }
`;
