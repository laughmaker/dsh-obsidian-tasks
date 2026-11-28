import type { Context } from '@deepseek-ai/cordis'
import { calendarCss } from './Calendar.tsx'

/**
 * Stylesheet for the task board.
 *
 * The visual language is a calm Reminders-like workspace: a quiet sidebar of
 * smart views on the right, a secondary date index, and one readable content
 * column on the left. Colour
 * is reserved for meaning (view identity, completion, warnings); chrome stays
 * on the host's theme tokens so light and dark are both native.
 *
 * The host's module loader has no CSS pipeline, so the plugin injects one
 * global `<style>` sheet stamped with the plugin id (evicted on unload). The
 * calendar sheet lives with its component and is appended below.
 */
export const PLUGIN_ID = 'dsh-obsidian-tasks'

/** Stylesheet name (for the style tag's data attribute). */
export const SHEET_NAME = 'board.css'

export const css = String.raw`
.ob-rem-page {
  /* Match the main DSH frame, including the opaque sticky composer strip. */
  --ob-canvas: var(--dsw-alias-bg-base, #fff);
  --ob-surface: #fffdf9;
  /* Use the opaque background layer behind the host's menu treatment. */
  --ob-popover: var(--dsw-alias-bg-layer-3, #f7f7f8);
  --ob-subtle: #eeebe5;
  --ob-hover: #e6e2db;
  --ob-ink: #292724;
  --ob-secondary: #514d47;
  --ob-muted: #625d55;
  /* Resolve the line against the canvas once so it paints the same on every surface. */
  --ob-line-tint: #1f1f1f;
  --ob-border: color-mix(in srgb, var(--ob-canvas), var(--ob-line-tint) 14%);
  --ob-card-fill: rgb(195 195 195 / 0.2);
  --ob-card-radius: 16px;
  /* Opaque fills keep the pills distinct on both the canvas and the composer. */
  --ob-button-fill: #a6a6a9;
  --ob-button-hover: #98989d;
  --ob-button-disabled: #c6c6c9;
  --ob-button-muted: #505055;
  --ob-button-accent: #0d294c;
  --ob-accent: #215cb3;
  --ob-action-hover: #184987;
  --ob-on-accent: #fff;
  --ob-selected: #e3ecfa;
  --ob-selected-hover: #d6e5fa;
  --ob-warning: #835008;
  --ob-danger: #a22632;
  --ob-success: #286246;
  --ob-content-max: 820px;
  --ob-mark: 20px;
  --ob-composer-inset: 13px;
  --ob-side-w: 248px;
  container-type: inline-size;
  position: relative;
  /* The browser column sits on the right: the main pane owns the first grid
     column and the sidebar the second, so the whole column (smart views and
     timeline together) flips without changing the component tree. */
  display: grid; grid-template-columns: minmax(0, 1fr) var(--ob-side-w);
  height: 100%; min-height: 0;
  color: var(--ob-ink);
  font: inherit; background: var(--ob-canvas);
}
/* The host publishes this marker for its resolved theme, including System mode. */
body[data-ds-dark-theme] .ob-rem-page {
  --ob-surface: #2c2926;
  --ob-popover: var(--dsw-alias-bg-layer-3, #2b2b2e);
  --ob-subtle: #36322e;
  --ob-hover: #413c37;
  --ob-ink: #f3efe9;
  --ob-secondary: #d2c9be;
  --ob-muted: #b8aea2;
  --ob-line-tint: #b9b9b9;
  --ob-card-fill: rgb(100 100 100 / 0.2);
  --ob-button-fill: #606064;
  --ob-button-hover: #6c6c70;
  --ob-button-disabled: #48484c;
  --ob-button-muted: #c5c5c9;
  --ob-button-accent: #edf4ff;
  --ob-accent: #8bb9ff;
  --ob-action-hover: #a6caff;
  --ob-on-accent: #16253d;
  --ob-selected: #303d50;
  --ob-selected-hover: #394b64;
  --ob-warning: #edba70;
  --ob-danger: #ff9da5;
  --ob-success: #96d6b3;
}
.ob-rem-page ::selection { background: var(--ob-selected-hover); color: var(--ob-ink); }
.ob-rem-page input { caret-color: var(--ob-accent); }
.ob-rem-page > .ob-rem-side { grid-column: 2; grid-row: 1; }
.ob-rem-page > .ob-rem-pane { grid-column: 1; grid-row: 1; }
.ob-rem-page-collapsed { grid-template-columns: minmax(0, 1fr) 56px; }

/* Drag handle between the pane and the right-hand browser column. It sits on
   the seam so it never steals width, and grows visually only while hovered or
   dragging. */
.ob-rem-resizer {
  position: absolute; top: 0; bottom: 0; z-index: 8;
  right: calc(var(--ob-side-w) - 3px); width: 7px;
  border: 0; padding: 0; background: transparent; cursor: col-resize;
  touch-action: none;
}
.ob-rem-resizer::after {
  content: ''; position: absolute; top: 0; bottom: 0; right: 3px; width: 1px;
  background: transparent; transition: background 0.12s ease;
}
.ob-rem-resizer:hover::after,
.ob-rem-resizer:focus-visible::after,
.ob-rem-resizer[data-dragging='true']::after {
  background: var(--ob-accent);
}
.ob-rem-resizer:focus-visible { outline: none; }
.ob-rem-page[data-resizing='true'] { cursor: col-resize; user-select: none; }

/* ── Right-hand browser ───────────────────────────────────────── */
.ob-rem-side {
  position: relative; isolation: isolate;
  display: flex; flex-direction: column; min-height: 0; gap: 2px;
  padding: 12px 10px; overflow: hidden;
  /* One surface: the browser column uses exactly the page container's flat
     base colour, so no gradient, glow or dot texture sets it apart. The
     left border is the only thing that separates it from the main pane. */
  background: var(--ob-canvas);
  border-left: 1px solid var(--ob-border);
  box-sizing: border-box;
  box-shadow: none;
}
.ob-rem-vaultrow {
  display: flex; align-items: center; gap: 8px;
  margin: 0 1px 8px; padding: 2px 2px 10px;
  border-bottom: 1px solid var(--ob-border);
  min-height: 34px;
}
/* This control row sits in the host's window-drag band. DS Bot is a frameless
   window: it sets data-windows-titlebar and DSH paints a 40px, full-width
   caption drag mask as the frame before-pseudo element, behind the page content.
   DSH normally exempts every interactive control from that mask through its
   html[data-platform=darwin] :is(button,a,input,select,...) rule; DS Bot sets the
   flag without data-platform, so that global exemption never fires and these
   bare select/button controls stay inside the drag mask -- their upper half is
   swallowed as a window drag while only the lower edge clicks. Re-apply the same
   exemption locally to just this row and its two controls; the rest of the title
   strip and the surrounding window keep dragging. */
.ob-rem-vaultrow,
.ob-rem-vaultselect,
.ob-rem-collapse {
  -webkit-app-region: no-drag;
  app-region: no-drag;
}
.ob-rem-vaultname {
  flex: 1; min-width: 0; font-size: 13px; font-weight: 650; letter-spacing: -0.01em;
  color: var(--ob-ink);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ob-rem-vaultselect {
  appearance: none; -webkit-appearance: none;
  flex: 1; min-width: 0; max-width: 100%;
  padding: 5px 22px 5px 9px;
  border: 1px solid transparent; border-radius: 8px;
  background-color: transparent;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath d='M2.5 4L5 6.5 7.5 4' fill='none' stroke='%23888b92' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 8px center; background-size: 10px 10px;
  color: var(--ob-ink);
  font: inherit; font-size: 12.5px; font-weight: 600; letter-spacing: -0.01em;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}
.ob-rem-vaultselect:hover {
  background-color: var(--ob-hover);
  border-color: var(--ob-border);
}
.ob-rem-collapse {
  flex: none; width: 32px; height: 32px; border-radius: 9px; border: 0;
  background: transparent; color: var(--ob-muted);
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
}
.ob-rem-collapse:hover:not(:disabled):not([aria-disabled='true']) { background: var(--ob-hover); color: var(--ob-ink); }
.ob-rem-collapse:disabled, .ob-rem-collapse[aria-disabled='true'] { cursor: default; opacity: 0.55; }
/* The host's panel glyph ships at its own intrinsic size and ignores the
   size prop in some builds; clamp it to the 15px used by the nav/timeline
   glyphs so every icon in the column reads at the same scale. max-* also
   wins over an inline width set by the host component. */
.ob-rem-side .ob-rem-collapse svg {
  width: 15px; height: 15px; max-width: 15px; max-height: 15px; flex: none;
}
.ob-rem-collapse-flip svg { transform: scaleX(-1); }
/* With the sidebar on the right, the panel glyph must point the other way:
   the expanded state shows a right-hand panel, the collapsed rail a left one. */
.ob-rem-side .ob-rem-collapse:not(.ob-rem-collapse-flip) svg { transform: scaleX(-1); }
.ob-rem-side .ob-rem-collapse.ob-rem-collapse-flip svg { transform: none; }

/* Smart views and timeline share a blue selected state. */
.ob-rem-nav { display: flex; flex-direction: column; gap: 1px; }
.ob-rem-navrow {
  display: flex; align-items: center; gap: 9px; width: 100%;
  padding: 6px 7px; border: 0; border-radius: 999px; /* pill */
  background: transparent; font: inherit; font-size: 13px; color: var(--ob-ink);
  text-align: left; cursor: pointer;
}
.ob-rem-navrow:hover { background: var(--ob-hover); }
.ob-rem-navrow-active { background: var(--ob-selected); }
.ob-rem-navrow-active:hover {
  background: var(--ob-selected-hover);
}
.ob-rem-navicon {
  flex: none; width: 24px; height: 24px; border-radius: 7px;
  display: inline-flex; align-items: center; justify-content: center;
  color: var(--ob-nav-color, var(--ob-accent));
  background: color-mix(in srgb, var(--ob-nav-color, var(--ob-accent)) 14%, transparent);
}
.ob-rem-navlabel { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ob-rem-navrow-active .ob-rem-navlabel { font-weight: 600; }
.ob-rem-navcount {
  flex: none; min-width: 18px; text-align: right;
  font-size: 11px; font-variant-numeric: tabular-nums; color: var(--ob-muted);
}
.ob-rem-navrow-active .ob-rem-navcount { color: var(--ob-secondary); }

/* Icon rail (user-collapsed or narrow page). */
.ob-rem-rail { display: flex; flex-direction: column; align-items: center; gap: 7px; padding-top: 4px; }
.ob-rem-railbtn {
  width: 32px; height: 32px; border-radius: 9px; border: 0; padding: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: transparent; cursor: pointer;
}
.ob-rem-railbtn .ob-rem-navicon {
  background: color-mix(in srgb, var(--ob-nav-color, var(--ob-accent)) 18%, transparent);
}
.ob-rem-railbtn:hover { background: var(--ob-hover); }
.ob-rem-railbtn-active { background: var(--ob-selected); }
.ob-rem-railbtn-active:hover { background: var(--ob-selected-hover); }
.ob-rem-railbtn-add { background: var(--ob-accent); color: var(--ob-on-accent); margin-top: 4px; }
.ob-rem-railbtn-add:hover { background: var(--ob-action-hover); }
.ob-rem-railhint {
  flex: none; width: 28px; height: 24px; margin: 6px 0 0;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 7px; font-size: 13px; line-height: 1;
  color: var(--ob-muted);
  background: var(--ob-subtle);
  cursor: help;
}

/* ── Timeline (secondary browsing, visually quiet) ───────────── */
.ob-rem-sidehead { display: flex; align-items: center; gap: 5px; margin: 18px 2px 4px; padding: 0 8px; }
.ob-rem-tl-icon {
  flex: none; width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center;
  color: var(--ob-secondary);
}
.ob-rem-tl-label {
  font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--ob-muted);
}
.ob-rem-tl {
  position: relative;
  flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden;
  padding: 2px 2px 8px;
}
.ob-rem-tltree { position: relative; }
.ob-rem-tlgroup { margin-bottom: 1px; }
/* Each expanded period owns its guide. Its centre is directly below the dot.
   The horizontal branch runs from the guide to the dot column (28px). */
.ob-rem-tlchildren {
  margin-left: 15.5px; padding-left: 14.5px;
  border-left: 1px solid var(--ob-border);
}
.ob-rem-tlrow {
  position: relative;
  display: flex; align-items: center; gap: 2px;
  min-width: 0; padding: 4px 5px; border-radius: 999px; /* pill */
}
.ob-rem-tlchildren > .ob-rem-tlgroup > .ob-rem-tlrow::before,
.ob-rem-tlchildren > .ob-rem-tlrow::before {
  content: ''; position: absolute; left: -14.5px; top: 50%; width: 27px;
  border-top: 1px solid var(--ob-border); pointer-events: none;
}
.ob-rem-tlrow-year { padding-top: 7px; padding-bottom: 7px; }
.ob-rem-tlrow-month { padding-top: 4px; padding-bottom: 4px; }
.ob-rem-tlrow-day { padding-top: 2px; padding-bottom: 2px; }
.ob-rem-tlrow:hover { background: var(--ob-hover); }
.ob-rem-tlrow-active {
  background: var(--ob-selected);
  box-shadow: inset 0 0 0 1px var(--ob-border);
}
.ob-rem-tlname {
  flex: 1; min-width: 0; border: 0; background: transparent; padding: 0; font: inherit;
  text-align: left; color: inherit; cursor: pointer;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ob-rem-tlname:hover { text-decoration: underline; text-underline-offset: 2px; }
.ob-rem-tlname-year { font-size: 13px; font-weight: 650; letter-spacing: -0.01em; }
.ob-rem-tlname-month { font-size: 12px; font-weight: 500; color: var(--ob-secondary); }
.ob-rem-tlname-day { font-size: 11.5px; color: var(--ob-secondary); }
.ob-rem-tlrow-active .ob-rem-tlname { color: var(--ob-ink); font-weight: 600; }
.ob-rem-tlcount {
  flex: none; margin-left: auto; padding-left: 8px;
  font-size: 10.5px; font-variant-numeric: tabular-nums; color: var(--ob-muted);
}
.ob-rem-tlrow-active .ob-rem-tlcount { color: var(--ob-secondary); }
/* Inset the shared count column without moving the labels or their hit targets. */
.ob-rem-navcount, .ob-rem-tlcount { transform: translateX(-8px); }
/* Round disclosure buttons retain the original 22px target and keyboard focus.
   The dot itself is the node marker; filled means expanded, accent means selected. */
.ob-rem-tltoggle, .ob-rem-tldaymarker {
  flex: none; width: 22px; height: 22px; padding: 0;
  display: inline-flex; align-items: center; justify-content: center;
}
.ob-rem-tltoggle {
  border: 0; border-radius: 6px; background: transparent;
  color: var(--ob-secondary); cursor: pointer;
}
.ob-rem-tltoggle:hover { background: var(--ob-hover); color: var(--ob-accent); }
.ob-rem-tldot {
  box-sizing: border-box; width: 7px; height: 7px; border: 1px solid currentColor;
  border-radius: 50%; background: transparent; flex: none;
}
.ob-rem-tltoggle[aria-expanded='true'] .ob-rem-tldot { background: currentColor; }
.ob-rem-tldaymarker { color: var(--ob-muted); }
.ob-rem-tldot-day { width: 6px; height: 6px; border-radius: 1px; transform: rotate(45deg); }
.ob-rem-tlrow:hover .ob-rem-tldaymarker { color: var(--ob-accent); }
.ob-rem-tlrow-active .ob-rem-tltoggle .ob-rem-tldot { border-color: var(--ob-accent); }
.ob-rem-tlrow-active .ob-rem-tltoggle[aria-expanded='true'] .ob-rem-tldot { background: var(--ob-accent); }
.ob-rem-tlrow-active .ob-rem-tldot-day {
  color: var(--ob-accent); background: currentColor;
  outline: 1px solid currentColor;
  outline-offset: 1px;
}
.ob-rem-tlempty { padding: 8px 4px; font-size: 11.5px; color: var(--ob-muted); }
.ob-rem-tlerror { padding: 8px 6px; font-size: 11.5px; line-height: 1.5; color: var(--ob-secondary); }

/* Tag index at the bottom of the timeline. */
.ob-rem-tags {
  position: relative; z-index: 2;
  margin-top: 12px; padding-top: 10px;
  border-top: 1px solid var(--ob-border);
  /* Inherit the browser column's surface instead of painting a solid block. */
  background: transparent;
}
.ob-rem-tagshead {
  padding: 0 4px 4px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em;
  text-transform: uppercase; color: var(--ob-muted);
}
.ob-rem-tagrow {
  display: flex; align-items: center; gap: 6px; width: 100%;
  padding: 3px 5px; border: 0; border-radius: 6px; background: transparent;
  font: inherit; text-align: left; color: var(--ob-secondary); cursor: pointer;
}
.ob-rem-tagrow:hover { background: var(--ob-hover); }
.ob-rem-tagrow-active { background: color-mix(in srgb, var(--ob-accent) 12%, transparent); color: var(--ob-accent); }
.ob-rem-taghash { flex: none; font-size: 10.5px; color: var(--ob-muted); }
.ob-rem-tagname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; }

/* ── Right pane ───────────────────────────────────────────────── */
.ob-rem-pane { min-height: 0; overflow-y: auto; background: var(--ob-canvas); }
.ob-rem-content {
  width: 100%; max-width: var(--ob-content-max, 820px); margin: 0 auto;
  min-height: 100%; box-sizing: border-box;
  display: flex; flex-direction: column;
  padding: 30px 40px 56px;
}
.ob-rem-header { padding: 2px 2px 12px; border-bottom: 1px solid var(--ob-border); }
.ob-rem-titleline { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.ob-rem-titlewrap { min-width: 0; }
.ob-rem-eyebrow {
  margin-bottom: 3px;
  font-size: 10.5px; font-weight: 650; letter-spacing: 0.09em; text-transform: uppercase;
  color: var(--ob-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ob-rem-bigtitle {
  margin: 0; font-family: Georgia, 'Noto Serif CJK SC', 'Songti SC', SimSun, serif;
  font-size: 36px; line-height: 43px; font-weight: 700; letter-spacing: -0.025em;
  color: var(--ob-ink);
  min-width: 0; overflow-wrap: anywhere;
}
.ob-rem-bigtitle:lang(zh) {
  font-family: 'Noto Serif CJK SC', 'Songti SC', SimSun, Georgia, serif;
  letter-spacing: 0;
}
.ob-rem-headright { display: flex; align-items: baseline; gap: 5px; flex: none; }
.ob-rem-bigcount { font-size: 15px; font-weight: 650; letter-spacing: -0.01em; color: var(--ob-ink); font-variant-numeric: tabular-nums; }
.ob-rem-bigcountlabel { font-size: 11.5px; color: var(--ob-secondary); }

.ob-rem-subbar {
  display: flex; align-items: center; flex-wrap: wrap; gap: 10px;
  margin-top: 6px; min-height: 28px;
  font-size: 12px; color: var(--ob-secondary);
}
.ob-rem-completed { color: var(--ob-muted); }
.ob-rem-linkbtn {
  border: 0; background: transparent; color: var(--ob-muted);
  font: inherit; font-size: 12px; cursor: pointer; min-height: 28px; padding: 0 4px;
}
.ob-rem-linkbtn:hover { color: var(--ob-secondary); text-decoration: underline; }
.ob-rem-tagfilter {
  display: inline-flex; align-items: center; gap: 5px;
  border: 1px solid var(--ob-accent);
  background: color-mix(in srgb, var(--ob-accent) 8%, transparent); color: var(--ob-accent);
  border-radius: 999px; padding: 2px 8px; font: inherit; font-size: 11.5px; cursor: pointer;
}
.ob-rem-datectl { flex: none; max-width: 100%; }
.ob-rem-datectl .ob-rem-calpop { left: 0; right: auto; }
.ob-rem-datepill {
  display: inline-flex; align-items: center; gap: 6px;
  border: 0; border-radius: 999px; /* pill */
  min-height: 28px; padding: 4px 13px; font: inherit; font-size: 11.5px; white-space: nowrap;
  color: var(--ob-ink);
  background: var(--ob-button-fill); cursor: pointer;
}
.ob-rem-datepill:hover { color: var(--ob-ink); background: var(--ob-button-hover); }
.ob-rem-calpop { position: absolute; top: calc(100% + 8px); right: 0; z-index: 20; }
.ob-rem-calpop-left { right: auto; left: 0; }
/* Keep the fixed-size calendar usable inside the smallest embedded panel. */
.ob-rem-calpop .ob-rem-cal { width: min(268px, calc(100cqw - 80px)); max-width: 268px; }

/* ── Add-task composer ────────────────────────────────────────── */
/* Sticky composer: the top padding is the breathing room it keeps once pinned. */
.ob-rem-addbar { position: sticky; top: 0; z-index: 4; padding: 16px 0 16px; background: var(--ob-canvas); }
.ob-rem-addcard {
  display: flex; flex-direction: column; gap: 6px;
  padding: 12px var(--ob-composer-inset) 10px; border: 0; border-radius: var(--ob-card-radius);
  background: var(--ob-card-fill);
}
.ob-rem-addbar-row { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ob-rem-addbar-row .ob-rem-add-input { min-height: 34px; }
.ob-rem-addbar-row .ob-rem-add-submit { min-height: 34px; }
.ob-rem-addmeta {
  position: relative; display: flex; align-items: center; gap: 12px;
  padding-inline-start: 34px; min-width: 0;
}
.ob-rem-addbtn {
  flex: none; width: 24px; height: 24px; border-radius: 50%; border: 0; padding: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ob-accent); color: var(--ob-on-accent); cursor: pointer;
}
.ob-rem-addbtn:hover { background: var(--ob-action-hover); }
.ob-rem-addbtn:disabled { opacity: 0.45; cursor: default; }
.ob-rem-add-submit {
  flex: none; min-height: 30px; padding: 4px 12px; border: 0; border-radius: 999px; /* pill */
  color: var(--ob-ink); background: var(--ob-button-fill); font: inherit; font-size: 11.5px; font-weight: 650;
  white-space: nowrap; cursor: pointer;
}
.ob-rem-add-submit:hover:not(:disabled) { background: var(--ob-button-hover); }
.ob-rem-add-submit:disabled {
  color: var(--ob-button-muted); background: var(--ob-button-disabled);
  cursor: default;
}
.ob-rem-add-input {
  flex: 1; min-width: 0; border: 0; border-bottom: 1px solid var(--ob-border);
  padding: 2px 1px 3px; border-radius: 0;
  background: transparent; outline: none;
  color: var(--ob-ink); font: inherit; font-size: 13.5px;
}
.ob-rem-add-input::placeholder { color: var(--ob-muted); }
.ob-rem-add-input:disabled { opacity: 0.6; }
.ob-rem-addtarget { flex: none; display: flex; align-items: center; gap: 5px; }
.ob-rem-addtarget .ob-rem-calpop, .ob-rem-addtarget .ob-rem-targetmenu { left: 0; right: auto; }
/* Target menu: where a new task goes — Inbox, a relative day, or a picked date. */
.ob-rem-targetmenu {
  position: absolute; top: calc(100% + 8px); right: 0; z-index: 20;
  display: flex; flex-direction: column; gap: 1px; min-width: 168px;
  padding: 6px; border-radius: var(--ob-card-radius);
  background: var(--ob-popover);
  box-shadow: 0 10px 26px rgb(0 0 0 / 0.16);
}
.ob-rem-targetmenu-item {
  display: flex; align-items: center; gap: 7px; width: 100%;
  padding: 6px 8px; border: 0; border-radius: 7px;
  background: transparent; color: var(--ob-ink);
  font: inherit; font-size: 12.5px; text-align: left; cursor: pointer;
}
.ob-rem-targetmenu-item:hover { background: var(--ob-hover); }
.ob-rem-targetmenu-item[aria-checked='true'] {
  background: var(--ob-selected); color: var(--ob-accent); font-weight: 650;
}
.ob-rem-targetmenu-item:disabled { color: var(--ob-muted); cursor: not-allowed; }
.ob-rem-targetmenu-item:disabled:hover { background: transparent; }
.ob-rem-targetmenu-date { margin-top: 2px; padding-top: 7px; border-top: 1px solid var(--ob-border); border-radius: 0 0 7px 7px; color: var(--ob-secondary); }
.ob-rem-addtarget-label { font-size: 10.5px; color: var(--ob-muted); }
.ob-rem-datechip {
  display: inline-flex; align-items: center; gap: 4px;
  border: 0; border-radius: 999px; min-height: 28px; padding: 4px 10px; /* pill */
  font: inherit; font-size: 11.5px; white-space: nowrap;
  color: var(--ob-ink);
  background: var(--ob-button-fill); cursor: pointer;
}
.ob-rem-datechip:hover { color: var(--ob-ink); background: var(--ob-button-hover); }
.ob-rem-datechip-other,
.ob-rem-datechip-other:hover { color: var(--ob-button-accent); }
.ob-rem-addhint {
  flex: 1; display: flex; align-items: center; justify-content: space-between; gap: 3px 10px;
  font-size: 10.5px; line-height: 15px; color: var(--ob-muted); min-width: 0;
  visibility: hidden;
}
.ob-rem-addcard:focus-within .ob-rem-addhint { visibility: visible; }
.ob-rem-addhint-path { display: flex; align-items: baseline; gap: 4px; min-width: 0; }
.ob-rem-addhint-main, .ob-rem-addhint-tip { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ob-rem-addhint-new { flex: none; color: var(--ob-warning); font-weight: 550; }
.ob-rem-addhint-tip { flex: 0 0 auto; max-width: 50%; }

/* ── One-line status strip: replaces the old overdue / done cards ─ */
.ob-rem-statusbar {
  display: flex; align-items: center; gap: 9px; width: 100%;
  min-height: 36px; box-sizing: border-box;
  margin: 2px 0 10px; padding: 4px 10px;
  border: 0; border-radius: 8px;
  background: var(--ob-surface);
  font: inherit; text-align: left; color: inherit;
}
button.ob-rem-statusbar { cursor: pointer; }
.ob-rem-statusbar.ob-rem-statusbar-alert {
  background: var(--ob-surface);
}
.ob-rem-statusbar[data-overdue='true'] {
  padding-block: 12px;
  border-radius: var(--ob-card-radius);
  background: var(--ob-card-fill);
}
.ob-rem-statusbar[data-overdue='true'] .ob-rem-statusbar-copy {
  flex-wrap: wrap; row-gap: 2px;
}
.ob-rem-statusbar[data-overdue='true'] :is(.ob-rem-statusbar-title, .ob-rem-statusbar-hint) {
  white-space: normal; overflow-wrap: anywhere;
}
.ob-rem-statusbar.ob-rem-statusbar-ok {
  background: color-mix(in srgb, var(--ob-success) 6%, var(--ob-surface));
}
.ob-rem-statusbar-icon {
  flex: none; width: 24px; height: 24px; border-radius: 7px;
  display: inline-flex; align-items: center; justify-content: center;
}
.ob-rem-statusbar-alert .ob-rem-statusbar-icon {
  color: var(--ob-warning);
  background: var(--ob-subtle);
}
.ob-rem-statusbar-ok .ob-rem-statusbar-icon {
  color: var(--ob-success);
  background: color-mix(in srgb, var(--ob-success) 12%, transparent);
}
.ob-rem-statusbar-copy { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 8px; overflow: hidden; }
.ob-rem-statusbar-title {
  flex: 0 1 auto; min-width: 0; font-size: 12px; font-weight: 650;
  color: var(--ob-ink);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ob-rem-statusbar-hint {
  min-width: 0; font-size: 11px; color: var(--ob-secondary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ob-rem-statusbar-action {
  flex: none; margin-left: auto; padding: 2px 4px;
  border: 0; background: transparent; font: inherit; font-size: 11.5px; font-weight: 600;
  color: var(--ob-accent); cursor: pointer; white-space: nowrap;
}
.ob-rem-statusbar-action:hover { text-decoration: underline; }

/* Reusable retry control for the main error state and the timeline sidebar. */
.ob-rem-retry {
  display: inline-flex; align-items: center; justify-content: center;
  margin-top: 8px; padding: 4px 10px;
  border: 1px solid var(--ob-border); border-radius: 7px;
  background: var(--ob-surface);
  color: var(--ob-accent); font: inherit; font-size: 11.5px; font-weight: 600; cursor: pointer;
}
.ob-rem-retry:hover {
  background: var(--ob-selected);
}

/* ── Task rows ────────────────────────────────────────────────── */
.ob-rem-rows { margin-top: 2px; }
.ob-rem-group { margin-bottom: 2px; }
.ob-rem-summary { margin: 40px 0 16px; }
.ob-rem-summary > .ob-rem-grouplabel {
  margin: 0; padding-top: 0;
  color: var(--ob-ink); font-size: 13px; line-height: 19px; letter-spacing: 0; text-transform: none;
}
.ob-rem-summary ul { margin: 0; padding-inline-start: calc(var(--ob-mark, 20px) + 11px); list-style: disc outside; }
/* Match the list marker's line box to the task text and editor. */
.ob-rem-summary li { display: list-item; line-height: 20px; }
.ob-rem-summary li::marker { color: var(--ob-muted); }
.ob-rem-summary .ob-rem-tedit:disabled { opacity: 0.55; cursor: default; }
.ob-rem-summary-unavailable { color: var(--ob-muted); margin: 0; }
.ob-rem-grouplabel {
  padding: 16px 2px 5px;
  font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--ob-muted);
}
.ob-rem-trow {
  position: relative;
  display: flex; align-items: flex-start; gap: 11px;
  padding: 10px 42px 10px 6px;
  /* The inline editor has an underline. The task row has no divider. */
  transition: background 0.1s ease;
}
/* Rows are static until edited: no hover fill, just the action affordances. */
.ob-rem-trow:hover { background: transparent; }
/* Rows with two trailing actions (carry + Inbox) reserve room so the inline
   editor's delete button never sits underneath them. */
.ob-rem-trow-two-meta { padding-right: 74px; }
/* Keep the row surface quiet while the input supplies its own focus ring. */
.ob-rem-trow-editing,
.ob-rem-trow-editing:hover,
.ob-rem-trow-editing:focus-within {
  background: transparent;
}
.ob-rem-check {
  flex: none; width: var(--ob-mark, 20px); height: var(--ob-mark, 20px); margin-top: 1px; border-radius: 50%;
  border: 1.5px solid var(--ob-muted); background: transparent;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0;
  transition: background 0.12s, border-color 0.12s, opacity 0.12s;
}
.ob-rem-check:hover { border-color: var(--ob-accent); }
.ob-rem-check:disabled { opacity: 0.55; cursor: default; }
.ob-rem-check svg { opacity: 0; transition: opacity 0.1s; }
.ob-rem-check-done { background: var(--ob-accent); border-color: var(--ob-accent); color: var(--ob-on-accent); }
.ob-rem-check-done svg { opacity: 1; }
.ob-rem-tbody { flex: 1; min-width: 0; }
.ob-rem-ttextline { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 6px; }
.ob-rem-tedit {
  border: 0; background: transparent; padding: 0; margin: 0;
  font: inherit; font-size: 13.5px; line-height: 20px; text-align: left;
  color: inherit; cursor: text; word-break: break-word;
}
.ob-rem-tedit:hover { text-decoration: underline; text-underline-offset: 2px; text-decoration-color: var(--ob-muted); }
.ob-rem-trow-done .ob-rem-tedit {
  color: var(--ob-secondary);
  text-decoration: line-through;
  text-decoration-color: var(--ob-muted);
}
.ob-rem-tag {
  border: 0; border-radius: 999px; padding: 1px 6px;
  background: color-mix(in srgb, var(--ob-accent) 9%, transparent); color: var(--ob-accent);
  font: inherit; font-size: 10.5px; font-weight: 600; cursor: pointer;
}
.ob-rem-tag:hover { background: color-mix(in srgb, var(--ob-accent) 15%, transparent); text-decoration: none; }
.ob-rem-tmeta {
  position: absolute; top: 7px; right: 6px;
  display: flex; gap: 6px; margin: 0;
  opacity: 0.9; transition: opacity 0.1s ease;
}
.ob-rem-trow:hover .ob-rem-tmeta, .ob-rem-trow:focus-within .ob-rem-tmeta { opacity: 1; }
/* Keep the open move calendar above adjacent rows and the sticky composer. */
.ob-rem-tmeta:has(.ob-rem-calpop) { z-index: 5; opacity: 1; }
.ob-rem-chipwrap { position: relative; display: inline-flex; }
.ob-rem-chip {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  width: 26px; height: 26px; box-sizing: border-box;
  border: 0; border-radius: 6px; padding: 0; font: inherit; font-size: 10.5px;
  color: var(--ob-muted); background: transparent; cursor: pointer;
}
.ob-rem-chip:hover { color: var(--ob-secondary); background: var(--ob-subtle); }
/* Top-align the input with the read-only text button: centring it inside the
   taller delete-button row nudged the text ~1px down on focus. */
.ob-rem-editrow { display: flex; align-items: flex-start; gap: 8px; }
.ob-rem-edit-input {
  flex: 1; min-width: 0; font: inherit; font-size: 13.5px; line-height: 20px;
  /* Reserve two pixels below the text for the underline without increasing
     the flex row's height. */
  padding: 0 0 1px; margin-bottom: -2px; border-radius: 0; background: transparent;
  border: 0; border-bottom: 1px solid var(--ob-border);
  color: var(--ob-ink); outline: none;
}
.ob-rem-editbtn {
  flex: none; width: 22px; height: 22px; border-radius: 6px; border: 0; padding: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ob-subtle);
  color: var(--ob-secondary); cursor: pointer;
}
.ob-rem-editbtn:hover { background: var(--ob-hover); color: var(--ob-ink); }
.ob-rem-editbtn-danger:hover {
  background: color-mix(in srgb, var(--ob-danger) 14%, transparent);
  color: var(--ob-danger);
}

/* Empty and loading states. */
.ob-rem-empty {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  min-height: 220px; padding: 40px 16px; text-align: center;
  font-size: 12.5px; color: var(--ob-muted);
}
.ob-rem-empty-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; margin-bottom: 2px; border-radius: 50%;
  background: var(--ob-subtle); color: var(--ob-muted);
}
.ob-rem-empty-title { font-size: 13.5px; font-weight: 600; color: var(--ob-secondary); }
.ob-rem-empty-hint { font-size: 11.5px; color: var(--ob-muted); }
.ob-rem-empty-action {
  margin-top: 4px; border: 0; background: transparent; color: var(--ob-accent);
  font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; padding: 3px 6px; border-radius: 6px;
}
.ob-rem-empty-action:hover { background: color-mix(in srgb, var(--ob-accent) 8%, transparent); }

/* ── Toast: floats, never pushes the list around ───────────────── */
.ob-rem-toast {
  /* The main pane is on the left now, so the toast floats over that pane
     rather than over the right-hand browser column. */
  position: absolute; left: 20px; bottom: 18px; z-index: 40;
  display: flex; align-items: flex-start; gap: 8px;
  max-width: min(380px, calc(100% - 40px));
  padding: 9px 10px 9px 12px; border-radius: 9px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.16);
  font-size: 12px; line-height: 1.4;
}
.ob-rem-toast-text { flex: 1; min-width: 0; word-break: break-word; }
.ob-rem-toast-x {
  flex: none; border: 0; background: transparent; padding: 1px; cursor: pointer;
  color: inherit; opacity: 0.85; display: inline-flex; align-items: center;
}
.ob-rem-toast-x:hover { opacity: 1; }
.ob-rem-toast-ok {
  background: color-mix(in srgb, var(--ob-success) 12%, var(--ob-surface));
  color: var(--ob-success);
  border: 1px solid var(--ob-border);
}
.ob-rem-toast-error {
  background: color-mix(in srgb, var(--ob-danger) 10%, var(--ob-surface));
  color: var(--ob-danger);
  border: 1px solid var(--ob-border);
}

/* Trade one pixel of reserved bottom padding for the thicker line so
   focus leaves the text and surrounding rows in place. */
.ob-rem-page .ob-rem-add-input:focus,
.ob-rem-page .ob-rem-edit-input:focus {
  outline: none;
  box-shadow: none;
  border-bottom-width: 2px;
}
.ob-rem-page .ob-rem-add-input:focus { padding-bottom: 2px; }
.ob-rem-page .ob-rem-edit-input:focus { padding-bottom: 0; }

/* Other controls use the accent outline for keyboard focus in both themes. */
.ob-rem-navrow:focus-visible,
.ob-rem-railbtn:focus-visible,
.ob-rem-tlname:focus-visible,
.ob-rem-tltoggle:focus-visible,
.ob-rem-tagrow:focus-visible,
.ob-rem-datepill:focus-visible,
.ob-rem-targetmenu-item:focus-visible,
.ob-rem-datechip:focus-visible,
.ob-rem-addbtn:focus-visible,
.ob-rem-add-submit:focus-visible,
.ob-rem-collapse:focus-visible,
.ob-rem-linkbtn:focus-visible,
.ob-rem-tagfilter:focus-visible,
.ob-rem-empty-action:focus-visible,
.ob-rem-check:focus-visible,
.ob-rem-tedit:focus-visible,
.ob-rem-chip:focus-visible,
.ob-rem-tag:focus-visible,
.ob-rem-editbtn:focus-visible,
.ob-rem-toast-x:focus-visible,
.ob-rem-vaultselect:focus-visible,
.ob-rem-retry:focus-visible,
.ob-rem-statusbar:focus-visible,
.ob-rem-statusbar-action:focus-visible {
  outline: 2px solid var(--ob-accent); outline-offset: 1px;
}

/* ── Respond to the embedded board, not the host window ───────── */
@container (max-width: 1100px) {
  .ob-rem-content { padding: 24px 28px 44px; }
}
@container (max-width: 760px) {
  .ob-rem-content { padding: 20px 18px 36px; }
  .ob-rem-bigtitle { font-size: 30px; line-height: 36px; }
  .ob-rem-subbar { gap: 8px; }
}
@container (max-width: 520px) {
  .ob-rem-content { padding: 16px 12px 32px; }
  .ob-rem-eyebrow { white-space: normal; }
  .ob-rem-addmeta { gap: 8px; }
  .ob-rem-addhint { flex-direction: column; align-items: stretch; }
  .ob-rem-addhint-tip { max-width: none; }
  .ob-rem-datepill { padding: 3px 7px; }
  .ob-rem-statusbar-hint { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ob-rem-check svg, .ob-rem-addcard, .ob-rem-trow { transition: none; }
}

/* The host theme applies corner-shape: superellipse(1.5) to every element.
   Full-round shapes must opt back into circular corners, otherwise pill and
   circle outlines deform instead of forming true arcs; mirrors the host's
   own pill/circle treatment. */
.ob-rem-navrow, .ob-rem-tlrow, .ob-rem-tagfilter, .ob-rem-datepill,
.ob-rem-add-submit, .ob-rem-datechip, .ob-rem-tag,
.ob-rem-tldot, .ob-rem-addbtn, .ob-rem-check, .ob-rem-empty-icon {
  corner-shape: round;
}

/* Sidebar-foot shortcut, seated beside the built-in Plugin button in the
   sidebar's footer action row. Matches the row's 42px rhythm and host tokens so
   it reads as native chrome in both light and dark themes; collapses to a
   36px round icon when the sidebar is in its rail state. */
.ob-foot-root {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  min-width: 0;
}
.ob-foot-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  margin: 0;
  padding: 0 12px 0 10px;
  color: var(--dsw-alias-label-primary, inherit);
  background: transparent;
  border: none;
  border-radius: 12px;
  font: inherit;
  font-size: 14px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  corner-shape: round;
}
.ob-foot-badge:hover {
  background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 10%, transparent));
}
.ob-foot-badge:focus-visible {
  outline: 2px solid #0a84ff;
  outline-offset: 1px;
}
.ob-foot-label {
  overflow: hidden;
  text-overflow: ellipsis;
}
.ob-foot-root[data-rail='true'] {
  width: 36px;
  height: 36px;
}
.ob-foot-root[data-rail='true'] .ob-foot-badge {
  width: 36px;
  height: 36px;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-radius: 50%;
}
` + calendarCss

/**
 * Mount the board stylesheet for exactly the owning plugin lifetime.
 * @param ctx - owning plugin context.
 */
export function installStyles(ctx: Context): void {
  if (typeof document === 'undefined') return
  ctx.effect(() => {
    const tag = document.createElement('style')
    tag.dataset.plugin = PLUGIN_ID
    tag.dataset.pluginCss = `${PLUGIN_ID}/${SHEET_NAME}`
    tag.textContent = css
    document.head.appendChild(tag)
    return () => { tag.remove() }
  }, 'obsidian-tasks: board stylesheet')
}
