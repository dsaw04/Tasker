let previous: Promise<unknown> = Promise.resolve();
let isPageClosing = false;
const waiting = new Set<() => void>();

window.addEventListener("pagehide", () => {
  isPageClosing = true;
  waiting.forEach((go) => go());
});
// The page can come back, from the browser's back/forward cache.
window.addEventListener("pageshow", () => {
  isPageClosing = false;
});

/**
 * Sends requests one after the other, for changes that the server would mix up
 * when they arrive together. While the page is closing there is no time to
 * wait, so everything that is left goes out at once.
 */
export const sendInTurn = <T>(send: () => Promise<T>): Promise<T> => {
  const turn = isPageClosing
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        const go = () => {
          waiting.delete(go);
          resolve();
        };
        waiting.add(go);
        void previous.then(go);
      });
  const request = turn.then(send);
  previous = request.catch(() => undefined);
  return request;
};
