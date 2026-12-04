import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { locales } from "@/i18n";
import { appUrl, mailConfigured, sendMail } from "@/lib/mail";
import { passwordResetEmail } from "@/lib/emailTemplates";
import { createResetToken, RESET_VALID_MINUTES } from "@/lib/passwordReset";

const schema = z.object({ email: z.string().trim().email(), locale: z.enum(locales) });

// One email per address every 2 minutes (in memory; the app runs as one process)
const COOLDOWN_MS = 2 * 60 * 1000;
const lastSent = new Map<string, number>();

/** Always answers the same way, so nobody can find out which emails have accounts. */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!mailConfigured()) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const { email, locale } = parsed.data;
  const user =
    (await prisma.user.findUnique({ where: { email } })) ??
    (await prisma.user.findUnique({ where: { email: email.toLowerCase() } }));

  if (user && Date.now() - (lastSent.get(user.id) ?? 0) > COOLDOWN_MS) {
    lastSent.set(user.id, Date.now());
    // The token goes after "#" so it never reaches server logs
    const resetUrl = `${appUrl()}/${locale}/auth/reset-password#${createResetToken(user)}`;
    // Not awaited: response time must not reveal whether the account exists
    void sendMail(
      passwordResetEmail({
        name: user.name,
        email: user.email,
        language: locale,
        resetUrl,
        validMinutes: RESET_VALID_MINUTES,
      })
    ).then((r) => {
      if (!r.ok) console.error(`[mail] password reset failed: ${r.error}`);
    });
  }

  return NextResponse.json({ ok: true });
}
