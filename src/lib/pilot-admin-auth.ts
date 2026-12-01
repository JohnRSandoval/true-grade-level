import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const PILOT_ADMIN_COOKIE = "tgl_admin_session";
export const PILOT_ADMIN_SESSION_SECONDS = 8 * 60 * 60;

function getAdminConfig() {
  const config = /^([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(process.env.PILOT_ADMIN_AUTH || "");
  return config && { accessHash: Buffer.from(config[1], "hex"), signingKey: Buffer.from(config[2], "hex") };
}

export function isPilotAdminConfigured(): boolean {
  return Boolean(getAdminConfig());
}

function signExpiry(expires: string, signingKey: Buffer) {
  return createHmac("sha256", signingKey).update(expires).digest();
}

export function createPilotAdminSession(accessKey: string, now = Date.now()): string | null {
  const config = getAdminConfig();
  if (!config || !/^[A-Za-z0-9_-]{43}$/.test(accessKey)) return null;
  const hash = createHash("sha256").update(accessKey).digest();
  if (!timingSafeEqual(config.accessHash, hash)) return null;

  const expires = String(Math.floor(now / 1000) + PILOT_ADMIN_SESSION_SECONDS);
  return `${expires}.${signExpiry(expires, config.signingKey).toString("hex")}`;
}

export function hasPilotAdminSession(session: string | undefined, now = Date.now()): boolean {
  const config = getAdminConfig();
  const token = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(session || "");
  if (!config || !token || Number(token[1]) <= Math.floor(now / 1000)) return false;

  const signature = Buffer.from(token[2], "hex");
  return timingSafeEqual(signExpiry(token[1], config.signingKey), signature);
}
