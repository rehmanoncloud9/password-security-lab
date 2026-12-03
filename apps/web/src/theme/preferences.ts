export type Theme = "light" | "dark";

/** Read only the non-sensitive display preference, defaulting to the obsidian-slate dark theme. */
export function readThemePreference(): Theme {
  try {
    return window.localStorage.getItem("psl-theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/** Persist the display preference only; no analyzer or laboratory values enter browser storage. */
export function saveThemePreference(theme: Theme): boolean {
  try {
    window.localStorage.setItem("psl-theme", theme);
    return true;
  } catch {
    return false;
  }
}
