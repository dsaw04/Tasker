import { afterEach, expect, it, vi } from "vitest";
import { page, PageLoadError } from "./lazy-page";

const reload = vi.fn();
vi.stubGlobal("location", { ...window.location, reload });

afterEach(() => {
  sessionStorage.clear();
  reload.mockClear();
});

const loadMissing = page(() => Promise.reject(new TypeError("Not found")));

it("reloads once to get a new version, then reports the problem", async () => {
  void loadMissing();
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));

  await expect(loadMissing()).rejects.toBeInstanceOf(PageLoadError);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("doesn't reload without a connection", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);

  await expect(loadMissing()).rejects.toBeInstanceOf(PageLoadError);
  expect(reload).not.toHaveBeenCalled();
});
