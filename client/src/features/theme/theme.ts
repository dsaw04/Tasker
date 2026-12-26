import { createContext, useContext } from "react";

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

/** Also read in index.html, which sets the theme before the first paint. */
const STORAGE_KEY = "tasker:theme";

export const readTheme = (): Theme => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return THEMES.find((theme) => theme === stored) ?? "system";
};

export const saveTheme = (theme: Theme) =>
  localStorage.setItem(STORAGE_KEY, theme);

interface ThemeContextValue {
  /** What the user picked, so it can be "system". */
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme needs a ThemeProvider above it");
  return context;
};
