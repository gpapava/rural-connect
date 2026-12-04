import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

/**
 * Stateless password-reset tokens: userId.expiry.signature. The signature covers
 * the current password hash, so a token stops working as soon as it has been used
 * (or the password changes any other way). No database table is needed.
 */
export const RESET_VALID_MINUTES = 60;

function sign(userId: string, expires: number, passwordHash: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", secret)
    .update(`password-reset:${userId}:${expires}:${passwordHash}`)
    .digest("base64url");
}

export function createResetToken(user: { id: string; passwordHash: string }): string {
  const expires = Date.now() + RESET_VALID_MINUTES * 60 * 1000;
  return `${user.id}.${expires}.${sign(user.id, expires, user.passwordHash)}`;
}

/** Returns the user the token belongs to, or null if invalid, expired or used. */
export async function verifyResetToken(token: string) {
  const [userId, exp, signature, extra] = token.split(".");
  const expires = Number(exp);
  if (!userId || !signature || extra !== undefined || !(expires > Date.now())) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  const given = Buffer.from(signature);
  const wanted = Buffer.from(sign(user.id, expires, user.passwordHash));
  return given.length === wanted.length && timingSafeEqual(given, wanted) ? user : null;
}
