import { isAxiosError } from "axios";

const GENERIC_MESSAGE = "Something went wrong. Please try again later.";

export const getErrorStatus = (error: unknown): number | undefined =>
  isAxiosError(error) ? error.response?.status : undefined;

/** The task endpoints reply with `message`, the user endpoints with `error` or `errors`. */
const getServerMessage = (data: unknown): string | undefined => {
  if (typeof data !== "object" || data === null) return undefined;

  const { message, error, errors } = data as Record<string, unknown>;
  if (typeof message === "string") return message;
  if (typeof error === "string") return error;
  if (Array.isArray(errors) && typeof errors[0]?.msg === "string") {
    return errors[0].msg;
  }
  return undefined;
};

/** Turns anything thrown by the API layer into a message fit for the user. */
export const getErrorMessage = (error: unknown): string => {
  if (!isAxiosError(error)) {
    return error instanceof Error ? error.message : GENERIC_MESSAGE;
  }
  if (!error.response) {
    return "Can't reach the server. Check your connection and try again.";
  }

  const { status, data } = error.response;
  if (status === 429) return "Too many requests. Please try again later.";
  if (status >= 500) return GENERIC_MESSAGE;
  return getServerMessage(data) ?? GENERIC_MESSAGE;
};
