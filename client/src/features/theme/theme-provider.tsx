import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useMediaQuery } from "@/lib/use-media-query";
import { readTheme, saveTheme, ThemeContext, type Theme } from "./theme";

/** Keeps the `dark` class on the root element in step with the chosen theme. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(readTheme);
  const isSystemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)"
  );
  const isDark = theme === "system" ? isSystemDark : theme === "dark";

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (next: Theme) => {
        saveTheme(next);
        if (prefersReducedMotion || !document.startViewTransition) {
          setTheme(next);
        } else {
          // Fades the whole page at once instead of each element on its own.
          document.startViewTransition(() => flushSync(() => setTheme(next)));
        }
      },
    }),
    [theme, prefersReducedMotion]
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
