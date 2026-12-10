export type ThemeMode = "light" | "dark";

const KEY = "thinkaloud_theme";

export function loadTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(KEY);
    // Migrate any previously stored "auto" or missing value to warm "light"
    return v === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", mode === "dark" ? "#18181a" : "#f4f3ef");
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* ignore */
  }
}
