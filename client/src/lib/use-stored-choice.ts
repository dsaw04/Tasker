import { useState } from "react";

/** One of a few options, remembered in the browser. */
export const useStoredChoice = <T extends string | number>(
  storageKey: string,
  options: readonly T[],
  fallback: T
) => {
  const [value, setValue] = useState<T>(() => {
    const stored = localStorage.getItem(storageKey);
    return options.find((option) => String(option) === stored) ?? fallback;
  });

  const saveValue = (next: T) => {
    localStorage.setItem(storageKey, String(next));
    setValue(next);
  };

  return [value, saveValue] as const;
};
