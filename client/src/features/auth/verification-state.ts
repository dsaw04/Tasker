/**
 * Navigation state that unlocks the email verification pages, which only make
 * sense when arriving from registration or a rejected login.
 */
export const VERIFICATION_STATE = { canVerify: true };

export const canVerify = (state: unknown): boolean =>
  typeof state === "object" &&
  state !== null &&
  "canVerify" in state &&
  state.canVerify === true;
