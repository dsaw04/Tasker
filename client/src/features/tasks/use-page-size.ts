import { useState } from "react";
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, type PageSize } from "./task-view";

const STORAGE_KEY = "tasker:tasks-per-page";

const readPageSize = () => {
  const stored = Number(localStorage.getItem(STORAGE_KEY));
  return PAGE_SIZES.find((size) => size === stored) ?? DEFAULT_PAGE_SIZE;
};

/** A preference rather than a filter, so it's kept in the browser and not the URL. */
export const usePageSize = () => {
  const [pageSize, setPageSize] = useState<PageSize>(readPageSize);

  const savePageSize = (size: PageSize) => {
    localStorage.setItem(STORAGE_KEY, String(size));
    setPageSize(size);
  };

  return [pageSize, savePageSize] as const;
};
