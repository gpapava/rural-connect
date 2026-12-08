import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveModuleLanguage } from "@/lib/modules";
import CertificateView from "@/components/CertificateView";

interface PageProps {
  params: { locale: string; id: string };
}

export default async function CertificatePage({ params: { locale, id } }: PageProps) {
  const session = await auth();
  if (!session) redirect(`/${locale}/auth/login`);

  const cert = await prisma.certificate.findUnique({
    where: { id },
    include: {
      neetUser:  { select: { id: true, name: true, country: true } },
      counselor: { select: { id: true, name: true } },
    },
  });

  if (!cert) notFound();

  // Only the NEET user or their counsellor may view
  if (session.user.id !== cert.neetUserId && session.user.id !== cert.counselorId) {
    redirect(`/${locale}/dashboard`);
  }

  const modules = await prisma.module.findMany({
    where: { language: await resolveModuleLanguage(locale) },
    orderBy: { order: "asc" },
    select: { title: true },
  });

  return (
    <CertificateView
      id={cert.id}
      neetName={cert.neetUser.name}
      counselorName={cert.counselor.name}
      issuedAt={cert.issuedAt}
      locale={locale}
      // Titles carry an "N. " prefix; the certificate numbers them itself
      moduleTitles={modules.map((m) => m.title.replace(/^\d+\.\s*/, ""))}
    />
  );
}
