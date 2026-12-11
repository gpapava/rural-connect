import { prisma } from "@/lib/prisma";
import { defaultLocale } from "@/i18n";

export type StudentRow = {
  id: string;
  name: string;
  email: string;
  lastLoginAt: string | null;
  modulesCompleted: number;
  modulesTotal: number;
  /** "complete" = summary + target sector filled (same rule as the NEET dashboard). */
  portfolio: "complete" | "started" | "none";
  stagesCompleted: number;
  /** Number of the ACTIVE stage, or null when none is active (not started / all done). */
  currentStage: number | null;
  certificate: boolean;
};

/**
 * Every NEET a counsellor works with (anyone they have a session or a stage with),
 * most recent session first, with learning, portfolio and counselling progress.
 */
export async function getMyStudents(counselorId: string): Promise<StudentRow[]> {
  const [sessions, stages] = await Promise.all([
    prisma.counselingSession.findMany({
      where: { counselorId },
      select: { neetUserId: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.counselingStage.findMany({
      where: { counselorId },
      select: { neetUserId: true, number: true, status: true },
    }),
  ]);

  const ids: string[] = [];
  for (const s of sessions) if (!ids.includes(s.neetUserId)) ids.push(s.neetUserId);
  for (const s of stages) if (!ids.includes(s.neetUserId)) ids.push(s.neetUserId);
  if (ids.length === 0) return [];

  const [users, modules, progress, certificates] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        name: true,
        email: true,
        language: true,
        lastLoginAt: true,
        portfolio: { select: { summary: true, targetSector: true } },
      },
    }),
    prisma.module.findMany({ select: { id: true, language: true } }),
    prisma.userModuleProgress.findMany({
      where: { userId: { in: ids }, status: "COMPLETED" },
      select: { userId: true, moduleId: true },
    }),
    prisma.certificate.findMany({ where: { neetUserId: { in: ids } }, select: { neetUserId: true } }),
  ]);

  // A NEET's module set is the one in their profile language, English fallback (like the library).
  const moduleLang = new Map(modules.map((m) => [m.id, m.language]));
  const countByLang: Record<string, number> = {};
  for (const m of modules) countByLang[m.language] = (countByLang[m.language] ?? 0) + 1;
  const certSet = new Set(certificates.map((c) => c.neetUserId));
  const byId = new Map(users.map((u) => [u.id, u]));

  const rows: StudentRow[] = [];
  for (const id of ids) {
    const u = byId.get(id);
    if (!u) continue;
    const lang = countByLang[u.language] ? u.language : defaultLocale;
    const own = stages.filter((s) => s.neetUserId === id);
    const p = u.portfolio;
    rows.push({
      id,
      name: u.name,
      email: u.email,
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      modulesCompleted: progress.filter((x) => x.userId === id && moduleLang.get(x.moduleId) === lang).length,
      modulesTotal: countByLang[lang] ?? 0,
      portfolio: p?.summary && p?.targetSector ? "complete" : p ? "started" : "none",
      stagesCompleted: own.filter((s) => s.status === "COMPLETED").length,
      // Stages are created lazily when the journey is first opened; until then the student is at stage 1.
      currentStage: own.length === 0 ? 1 : own.find((s) => s.status === "ACTIVE")?.number ?? null,
      certificate: certSet.has(id),
    });
  }
  return rows;
}
