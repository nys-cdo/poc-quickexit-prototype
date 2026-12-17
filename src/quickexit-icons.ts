import { registerIconLibrary } from "@nysds/components";

/**
 * The NYSDS icon set has no "exit" or "logout" icon, so this registers a
 * one-icon library through the documented `registerIconLibrary` API.
 *
 * The path is the Material Symbols "logout" glyph (Apache License 2.0).
 * Remove this file once NYSDS ships an exit icon in its default set.
 */
export const QUICKEXIT_ICON_LIBRARY = "nys-quickexit";

const ICONS: Record<string, string> = {
  exit: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h280v80H200v560h280v80H200Zm440-160-55-58 102-102H360v-80h327L585-622l55-58 200 200-200 200Z"/></svg>`,
};

let registered = false;

export function registerQuickexitIcons() {
  if (registered) return;
  registered = true;
  registerIconLibrary(QUICKEXIT_ICON_LIBRARY, {
    resolver: (name: string) =>
      ICONS[name] ? { type: "svg", content: ICONS[name] } : undefined,
  });
}
