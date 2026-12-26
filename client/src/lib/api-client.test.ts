import { describe, expect, it } from "vitest";
import { fakeApi } from "@/test/fake-api";
import { apiClient, SessionExpiredError } from "./api-client";

describe("session refresh", () => {
  it("refreshes once for concurrent 401s, then retries each request", async () => {
    let isSessionFresh = false;
    const protectedRoute = () =>
      isSessionFresh ? { status: 200, data: "ok" } : { status: 401 };
    const api = fakeApi({
      "GET /tasks": protectedRoute,
      "GET /metrics/streak": protectedRoute,
      "POST /users/refresh": async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        isSessionFresh = true;
        return { status: 200 };
      },
    });

    const responses = await Promise.all([
      apiClient.get("/tasks"),
      apiClient.get("/metrics/streak"),
    ]);

    expect(responses.map((response) => response.data)).toEqual(["ok", "ok"]);
    expect(api.count("POST /users/refresh")).toBe(1);
    // Auth is by cookie; the old client sent "Bearer undefined" on the retry.
    for (const { config } of api.calls) {
      expect(config.headers.has("Authorization")).toBe(false);
    }
  });

  it("resends the original body on the retry", async () => {
    let isSessionFresh = false;
    const bodies: unknown[] = [];
    fakeApi({
      "POST /task": ({ data }) => {
        bodies.push(JSON.parse(data));
        return { status: isSessionFresh ? 201 : 401 };
      },
      "POST /users/refresh": () => {
        isSessionFresh = true;
        return { status: 200 };
      },
    });

    await apiClient.post("/task", { description: "Walk the duck" });

    expect(bodies).toEqual([
      { description: "Walk the duck" },
      { description: "Walk the duck" },
    ]);
  });

  it.each([401, 403])(
    "reports an expired session when the refresh is rejected with %i",
    async (status) => {
      fakeApi({
        "GET /tasks": () => ({ status: 401 }),
        "POST /users/refresh": () => ({ status }),
      });

      await expect(apiClient.get("/tasks")).rejects.toBeInstanceOf(
        SessionExpiredError
      );
    }
  );

  it("replaces a token that the server can't read", async () => {
    let isSessionFresh = false;
    fakeApi({
      "GET /tasks": () =>
        isSessionFresh
          ? { status: 200, data: "ok" }
          : { status: 403, data: { error: "Invalid token" } },
      "POST /users/refresh": () => {
        isSessionFresh = true;
        return { status: 200 };
      },
    });

    expect((await apiClient.get("/tasks")).data).toBe("ok");
  });

  it("leaves other 403s alone", async () => {
    const api = fakeApi({
      "POST /task": () => ({ status: 403, data: { message: "Limit" } }),
    });

    await expect(apiClient.post("/task")).rejects.toMatchObject({
      response: { status: 403 },
    });
    expect(api.count("POST /users/refresh")).toBe(0);
  });

  it("doesn't treat a server outage during the refresh as signed out", async () => {
    fakeApi({
      "GET /tasks": () => ({ status: 401 }),
      "POST /users/refresh": () => ({ status: 503 }),
    });

    await expect(apiClient.get("/tasks")).rejects.toMatchObject({
      response: { status: 503 },
    });
  });

  it("gives up if the retried request is rejected as well", async () => {
    const api = fakeApi({
      "GET /tasks": () => ({ status: 401 }),
      "POST /users/refresh": () => ({ status: 200 }),
    });

    await expect(apiClient.get("/tasks")).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(api.count("GET /tasks")).toBe(2);
  });
});
