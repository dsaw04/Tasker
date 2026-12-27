/** Google answered with an error. */
export class GoogleError extends Error {
  constructor(status, reason) {
    super(`Google answered ${status} (${reason})`);
    this.name = "GoogleError";
    this.status = status;
  }
}

/** Tasker no longer has access: the user has to connect again. */
export class GoogleAccessError extends Error {
  constructor() {
    super("Access to Google Calendar has expired or was taken away");
    this.name = "GoogleAccessError";
  }
}
