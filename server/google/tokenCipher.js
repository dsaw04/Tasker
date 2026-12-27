import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

//Changing JWT_REFRESH_TOKEN makes stored tokens unreadable: users reconnect.
const getKey = () =>
  Buffer.from(
    crypto.hkdfSync(
      "sha256",
      process.env.JWT_REFRESH_TOKEN,
      "",
      "google-refresh-token",
      32
    )
  );

/**
 * Encrypts a token, so that a copy of the database alone gives no access to
 * anyone's Google Calendar.
 */
export const encryptToken = (token) => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
};

/**
 * Throws if the token was encrypted with another key, or was changed.
 */
export const decryptToken = (stored) => {
  const data = Buffer.from(stored, "base64");
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getKey(),
    data.subarray(0, IV_LENGTH)
  );
  decipher.setAuthTag(data.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH));
  return Buffer.concat([
    decipher.update(data.subarray(IV_LENGTH + TAG_LENGTH)),
    decipher.final(),
  ]).toString("utf8");
};
