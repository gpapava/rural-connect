import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verifyResetToken } from "@/lib/passwordReset";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const token = body?.token;
  const newPassword = body?.newPassword;

  if (typeof newPassword !== "string" || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72)
    return NextResponse.json({ error: "weak" }, { status: 400 });

  const user = typeof token === "string" ? await verifyResetToken(token) : null;
  if (!user) return NextResponse.json({ error: "link" }, { status: 400 });

  // mustChangePassword is left as is: imported users still need to give their
  // NEET declaration and GDPR consent on the first-login screen.
  const { count } = await prisma.user.updateMany({
    where: { id: user.id, passwordHash: user.passwordHash },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) },
  });
  if (!count) return NextResponse.json({ error: "link" }, { status: 400 });

  return NextResponse.json({ ok: true });
}
