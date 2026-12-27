import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { apiClient } from "@/lib/api-client";
import { makeAccount } from "./fake-account";

interface Reply {
  status: number;
  data?: unknown;
}

type Handler = (
  config: InternalAxiosRequestConfig
) => Reply | Promise<Reply>;

/** For everything that isn't about the account or Google Calendar. */
const DEFAULTS: Record<string, Handler> = {
  "GET /users/me": () => ({ status: 200, data: { user: makeAccount() } }),
  "GET /calendar": () => ({ status: 200, data: { calendar: { state: "off" } } }),
};

/**
 * Replaces the network under `apiClient`, keeping its interceptors in play.
 * Handlers are keyed by method and path, e.g. `GET /tasks`.
 */
export const fakeApi = (handlers: Record<string, Handler>) => {
  const calls: { route: string; config: InternalAxiosRequestConfig }[] = [];

  apiClient.defaults.adapter = async (config) => {
    const route = `${config.method?.toUpperCase()} ${config.url}`;
    calls.push({ route, config });

    const handler = { ...DEFAULTS, ...handlers }[route];
    if (!handler) throw new Error(`Unexpected request: ${route}`);

    const reply = await handler(config);
    const response: AxiosResponse = {
      data: reply.data,
      status: reply.status,
      statusText: "",
      headers: {},
      config,
    };
    if (reply.status >= 400) {
      throw new AxiosError(
        `Status ${reply.status}`,
        undefined,
        config,
        undefined,
        response
      );
    }
    return response;
  };

  return {
    calls,
    count: (route: string) =>
      calls.filter((call) => call.route === route).length,
  };
};
