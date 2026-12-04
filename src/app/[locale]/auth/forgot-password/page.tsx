import FundingBanner from "@/components/FundingBanner";
import LoginLanguageSelect from "@/components/LoginLanguageSelect";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export default function Page({ params: { locale } }: { params: { locale: string } }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-3">
          <span className="text-lg font-bold tracking-wider text-[#0f3d47]">RURAL-CONNECT</span>
          <LoginLanguageSelect locale={locale} path="/auth/forgot-password" />
        </div>
        <ForgotPasswordForm locale={locale} />
      </div>
      <FundingBanner variant="stacked" className="w-full max-w-md" />
    </div>
  );
}
