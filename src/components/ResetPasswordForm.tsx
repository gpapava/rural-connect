"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

export default function ResetPasswordForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError(t("passwordTooShort"));
    if (password !== confirm) return setError(t("passwordsDontMatch"));

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: window.location.hash.slice(1), newPassword: password }),
      });
      if (res.ok) return setDone(true);
      const data = await res.json().catch(() => ({}));
      setError(
        data.error === "link" ? t("resetLinkInvalid") : data.error === "weak" ? t("passwordTooShort") : t("genericError")
      );
    } catch {
      setError(t("genericError"));
    } finally {
      setLoading(false);
    }
  };

  const field = (id: string, label: string, value: string, onChange: (v: string) => void) => (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={id}
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field"
      />
    </div>
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t("resetTitle")}</h1>
      {done ? (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {t("resetDone")}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}
          {field("new-password", t("newPassword"), password, setPassword)}
          {field("confirm-password", t("confirmPassword"), confirm, setConfirm)}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? t("savingPassword") : t("resetSave")}
          </button>
        </form>
      )}
      <p className="flex justify-center gap-4 text-sm">
        {!done && (
          <Link href={`/${locale}/auth/forgot-password`} className="font-medium text-[#178593] hover:underline">
            {t("requestNewLink")}
          </Link>
        )}
        <Link href={`/${locale}/auth/login`} className="font-medium text-[#178593] hover:underline">
          {t("backToLogin")}
        </Link>
      </p>
    </div>
  );
}
