import { GoogleAccessError, GoogleError } from "./errors.js";
import { refreshAccessToken } from "./oauth.js";
import { decryptToken } from "./tokenCipher.js";

const API_URL = "https://www.googleapis.com/calendar/v3";
const TIMEOUT_MS = 10_000;
/** Tokens are replaced a little before they expire. */
const EXPIRY_MARGIN_MS = 60_000;

/** Access tokens per connection. They only live for an hour. */
const accessTokens = new Map();

export const forgetAccessToken = (connection) =>
  accessTokens.delete(connection.id);

const getAccessToken = async (connection) => {
  const cached = accessTokens.get(connection.id);
  if (cached && cached.expiresAt > Date.now()) return cached.accessToken;

  let refreshToken;
  try {
    refreshToken = decryptToken(connection.refreshToken);
  } catch {
    throw new GoogleAccessError();
  }
  const { accessToken, expiresInSeconds } =
    await refreshAccessToken(refreshToken);
  accessTokens.set(connection.id, {
    accessToken,
    expiresAt: Date.now() + expiresInSeconds * 1000 - EXPIRY_MARGIN_MS,
  });
  return accessToken;
};

const send = async (accessToken, path, { method = "GET", query, body } = {}) => {
  const url = `${API_URL}${path}${query ? `?${new URLSearchParams(query)}` : ""}`;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new GoogleError(
      response.status,
      data?.error?.errors?.[0]?.reason ?? "unknown"
    );
  }
  return data;
};

/**
 * The Google Calendar API for one user.
 * @param {Document | String} access - A connection, or an access token while
 * there is no connection yet.
 */
export const createCalendarApi = (access) => {
  const call = async (path, options) => {
    if (typeof access === "string") return send(access, path, options);
    try {
      return await send(await getAccessToken(access), path, options);
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    // Rejected before its time. A new one either works, or can't be had.
    forgetAccessToken(access);
    try {
      return await send(await getAccessToken(access), path, options);
    } catch (error) {
      throw error.status === 401 ? new GoogleAccessError() : error;
    }
  };

  return {
    get: (path) => call(path),
    patch: (path, body) => call(path, { method: "PATCH", body }),

    /** All items of a list. */
    list: async (path, query) => {
      const items = [];
      let pageToken;
      for (;;) {
        const page = await call(path, {
          query: { ...query, ...(pageToken && { pageToken }) },
        });
        items.push(...(page.items ?? []));
        pageToken = page.nextPageToken;
        if (!pageToken) return { items, timeZone: page.timeZone };
      }
    },
  };
};

export const eventsPath = (calendarId, eventId) =>
  `/calendars/${encodeURIComponent(calendarId)}/events${
    eventId ? `/${encodeURIComponent(eventId)}` : ""
  }`;
