"use client";

import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { LEGAL_CONTACT_EMAIL, type LegalSection } from "@/lib/legal/content";

type LegalDocumentLayoutProps = {
  titleKey: "legal.privacyTitle" | "legal.termsTitle";
  sections: LegalSection[];
};

export default function LegalDocumentLayout({ titleKey, sections }: LegalDocumentLayoutProps) {
  const t = useTranslations();
  const emailParams = { email: LEGAL_CONTACT_EMAIL };

  return (
    <div className="min-h-full bg-gradient-to-b from-emerald-50 to-slate-50">
      <main className="mx-auto max-w-3xl px-4 py-10 pb-16">
        <div className="mb-8">
          <Link href="/" className="text-sm font-medium text-emerald-700 hover:text-emerald-800">
            {t("legal.backHome")}
          </Link>
          <h1 className="mt-4 text-3xl font-semibold text-slate-900">{t(titleKey)}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {t("legal.lastUpdated", { date: t("legal.updatedOn") })}
          </p>
        </div>

        <article className="space-y-8 rounded-3xl border border-white bg-white p-6 shadow-sm sm:p-8">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">{t(section.titleKey)}</h2>
              {section.paragraphKeys.map((paragraphKey) => (
                <p key={paragraphKey} className="text-sm leading-7 text-slate-600">
                  {t(paragraphKey, emailParams)}
                </p>
              ))}
              {section.bulletKeys ? (
                <ul className="list-disc space-y-2 pr-5 text-sm leading-7 text-slate-600">
                  {section.bulletKeys.map((bulletKey) => (
                    <li key={bulletKey}>{t(bulletKey, emailParams)}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </article>

        <div className="mt-8 flex flex-wrap gap-4 text-sm">
          <Link href="/privacy" className="font-medium text-emerald-700 hover:text-emerald-800">
            {t("legal.privacyTitle")}
          </Link>
          <Link href="/terms" className="font-medium text-emerald-700 hover:text-emerald-800">
            {t("legal.termsTitle")}
          </Link>
        </div>
      </main>
    </div>
  );
}
