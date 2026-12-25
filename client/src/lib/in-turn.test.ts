import { afterEach, expect, it } from "vitest";
import { sendInTurn } from "./in-turn";

afterEach(() => {
  window.dispatchEvent(new Event("pageshow"));
});

/** Starts a request that stays open until its `finish` is called. */
const start = (name: string, sent: string[]) => {
  let finish = () => {};
  const request = sendInTurn(() => {
    sent.push(name);
    return new Promise<void>((resolve) => {
      finish = resolve;
    });
  });
  return { request, finish: () => finish() };
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

it("waits for the request before it, also when that one fails", async () => {
  const sent: string[] = [];
  const first = start("first", sent);
  const failing = sendInTurn(async () => {
    sent.push("failing");
    throw new Error("No");
  });
  const last = start("last", sent);
  await settle();
  expect(sent).toEqual(["first"]);

  first.finish();
  await expect(failing).rejects.toThrow("No");
  await settle();
  expect(sent).toEqual(["first", "failing", "last"]);
  last.finish();
});

it("sends everything at once when the page closes", async () => {
  const sent: string[] = [];
  const requests = [start("first", sent), start("second", sent)];
  await settle();

  window.dispatchEvent(new Event("pagehide"));
  requests.push(start("third", sent));
  await settle();
  expect(sent).toHaveLength(3);
  requests.forEach(({ finish }) => finish());
});
