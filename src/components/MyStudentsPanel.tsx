"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Award, ChevronRight, Search, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StudentRow } from "@/lib/myStudents";

type Props = { students: StudentRow[]; selectedId: string | null; locale: string };

export default function MyStudentsPanel({ students, selectedId, locale }: Props) {
  const t = useTranslations("counseling.students");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
  }, [students, query]);

  const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale) : t("never"));

  return (
    <section className="card mx-auto mb-6 max-w-7xl p-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#178593]" />
          <h2 className="text-lg font-semibold text-gray-900">{t("title")}</h2>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
            {students.length}
          </span>
        </div>
        {students.length > 5 && (
          <label className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("search")}
              className="w-56 rounded-lg border border-gray-200 py-1.5 pl-8 pr-3 text-sm focus:border-[#178593] focus:outline-none"
            />
          </label>
        )}
      </div>

      <div className="max-h-80 overflow-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="sticky top-0 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-5 py-2 font-medium">{t("colStudent")}</th>
              <th className="px-3 py-2 font-medium">{t("colModules")}</th>
              <th className="px-3 py-2 font-medium">{t("colPortfolio")}</th>
              <th className="px-3 py-2 font-medium">{t("colStage")}</th>
              <th className="px-3 py-2 font-medium">{t("colLastActive")}</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((s) => {
              const selected = s.id === selectedId;
              const pct = s.modulesTotal ? Math.round((s.modulesCompleted / s.modulesTotal) * 100) : 0;
              return (
                <tr key={s.id} className={cn("hover:bg-gray-50", selected && "bg-[#178593]/5")}>
                  <td className="px-5 py-2.5">
                    <Link href={`/${locale}/counseling?student=${s.id}`} className="block">
                      <span className={cn("font-medium", selected ? "text-[#178593]" : "text-gray-900")}>{s.name}</span>
                      <span className="block text-xs text-gray-500">{s.email}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 rounded-full bg-gray-100">
                        <div className="h-1.5 rounded-full bg-[#2f9e77]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="tabular-nums text-gray-700">
                        {s.modulesCompleted}/{s.modulesTotal}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        s.portfolio === "complete" && "bg-green-50 text-green-700",
                        s.portfolio === "started" && "bg-amber-50 text-amber-700",
                        s.portfolio === "none" && "bg-gray-100 text-gray-500"
                      )}
                    >
                      {t(`portfolio.${s.portfolio}`)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-gray-700">
                    {s.certificate ? (
                      <span className="inline-flex items-center gap-1 text-green-700">
                        <Award className="h-4 w-4" />
                        {t("certificate")}
                      </span>
                    ) : s.currentStage ? (
                      t("stageOf", { number: s.currentStage })
                    ) : s.stagesCompleted >= 5 ? (
                      t("allStagesDone")
                    ) : (
                      t("notStarted")
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-gray-500">{fmt(s.lastLoginAt)}</td>
                  <td className="px-3 py-2.5 text-right">
                    {selected ? (
                      <span className="text-xs font-medium text-[#178593]">{t("viewing")}</span>
                    ) : (
                      <Link
                        href={`/${locale}/counseling?student=${s.id}`}
                        className="inline-flex items-center gap-0.5 text-xs font-medium text-[#178593] hover:underline"
                      >
                        {t("open")}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-6 text-center text-gray-400">
                  {t("noMatch")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
