import { describe, expect, it } from "vitest";
import { fakeApi } from "@/test/fake-api";
import { apiClient } from "./api-client";
import { getErrorMessage } from "./api-error";

const messageFor = async (status: number, data?: unknown) => {
  fakeApi({ "GET /x": () => ({ status, data }) });
  return getErrorMessage(await apiClient.get("/x").catch((error) => error));
};

describe("getErrorMessage", () => {
  it.each([
    ["task endpoints", { message: "Duplicate task exists." }],
    ["user endpoints", { error: "Duplicate task exists." }],
    ["the validator", { errors: [{ msg: "Duplicate task exists." }] }],
  ])("reads the message format of %s", async (_name, data) => {
    expect(await messageFor(400, data)).toBe("Duplicate task exists.");
  });

  it("hides server internals", async () => {
    const message = await messageFor(500, { error: "E11000 duplicate key" });
    expect(message).toBe("Something went wrong. Please try again later.");
  });
});
