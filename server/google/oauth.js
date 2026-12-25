import { GoogleAccessError, GoogleError } from "./errors.js";

const CONSENT_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const TIMEOUT_MS = 10_000;

const SCOPES = [
  // Reads the events that become tasks, and answers invites.
  "https://www.googleapis.com/auth/calendar.events",
  // Finds the calendars that those events are in.
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
];

const getRedirectUri = () => `${process.env.BACKEND_URL}/api/calendar/callback`;

/**
 * The page where the user lets Tasker use their Google Calendar.
 */
export const getConsentUrl = (state) =>
  `${CONSENT_URL}?${new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: getRedirectUri(),
    response_type: "code",
    scope: SCOPES.join(" "),
    // Both are needed to get a refresh token, also when connecting again.
    access_type: "offline",
    prompt: "consent",
    state,
  })}`;

const requestToken = async (params) => {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      ...params,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = await response.json().catch(() => ({}));
  if (data.error === "invalid_grant") throw new GoogleAccessError();
  if (!response.ok) throw new GoogleError(response.status, data.error);
  return data;
};

/**
 * Trades the code from the consent page for tokens.
 * @returns {{ accessToken, refreshToken, hasAllScopes }} - The user can leave
 * out some of the permissions on the consent page.
 */
export const exchangeCode = async (code) => {
  const data = await requestToken({
    code,
    grant_type: "authorization_code",
    redirect_uri: getRedirectUri(),
  });
  const granted = (data.scope ?? "").split(" ");
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    hasAllScopes: SCOPES.every((scope) => granted.includes(scope)),
  };
};

export const refreshAccessToken = async (refreshToken) => {
  const data = await requestToken({
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  return { accessToken: data.access_token, expiresInSeconds: data.expires_in };
};

/**
 * Gives up access. Never throws, as the access may be gone already.
 */
export const revokeToken = async (token) => {
  try {
    await fetch(REVOKE_URL, {
      method: "POST",
      body: new URLSearchParams({ token }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Error revoking Google token:", error.message);
  }
};
