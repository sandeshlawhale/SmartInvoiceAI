/**
 * Locks secrets (such as a user's email password) before they are saved, with
 * AES-256-GCM and the key in EMAIL_ENCRYPTION_KEY. Someone with a copy of the
 * database alone cannot read them, and a changed value fails to open.
 */
import crypto from "crypto";

function key() {
  const secret = process.env.EMAIL_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) {
    throw new Error("EMAIL_ENCRYPTION_KEY is missing or shorter than 32 characters");
  }
  // Any long string works: it is turned into a 32-byte key
  return crypto.createHash("sha256").update(secret).digest();
}

export function secretBoxReady() {
  return (process.env.EMAIL_ENCRYPTION_KEY?.length ?? 0) >= 32;
}

/** "v1.<iv>.<tag>.<data>", all base64 */
export function lockSecret(plain: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), data].map((part) => (typeof part === "string" ? part : part.toString("base64"))).join(".");
}

export function openSecret(locked: string) {
  const [version, iv, tag, data] = locked.split(".");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Unknown secret format");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}
