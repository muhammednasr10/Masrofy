"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import {
  buildSupportContact,
  type SupportContact,
} from "@/lib/support/contact";
import { loadSupportContact } from "@/lib/support/contact-api";
import { getWhatsAppSupportUrl } from "@/lib/support/whatsapp";

type AccountSupportSectionProps = {
  email: string;
  fullName: string;
};

type SocialLink = {
  key: keyof Pick<SupportContact, "facebookUrl" | "instagramUrl" | "tiktokUrl" | "xUrl">;
  labelKey: string;
};

const SOCIAL_LINKS: SocialLink[] = [
  { key: "facebookUrl", labelKey: "account.supportFacebook" },
  { key: "instagramUrl", labelKey: "account.supportInstagram" },
  { key: "tiktokUrl", labelKey: "account.supportTiktok" },
  { key: "xUrl", labelKey: "account.supportX" },
];

export default function AccountSupportSection({ email, fullName }: AccountSupportSectionProps) {
  const t = useTranslations();
  const [contact, setContact] = useState(() => buildSupportContact(null));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const result = await loadSupportContact(supabase);
      if (!cancelled) {
        setContact(result.contact);
        setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const whatsappUrl = getWhatsAppSupportUrl({
    email,
    fullName,
    phone: contact.phone,
  });
  const visibleSocial = SOCIAL_LINKS.filter((item) => contact[item.key]);

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">{t("account.supportTitle")}</h3>
      <p className="mt-2 text-sm text-slate-500">{t("account.supportSubtitle")}</p>

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">{t("common.loading")}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#25D366] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1fb855]"
            >
              <span aria-hidden>💬</span>
              {t("account.whatsappSupport")}
            </a>
          ) : null}

          {contact.email ? (
            <div>
              <a
                href={`mailto:${contact.email}?subject=${encodeURIComponent(t("account.supportEmailSubject"))}`}
                className="inline-flex rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                {contact.email}
              </a>
            </div>
          ) : null}

          {!whatsappUrl && !contact.email ? (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {t("account.supportWhatsAppMissing")}
            </p>
          ) : null}

          {visibleSocial.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {visibleSocial.map((item) => (
                <a
                  key={item.key}
                  href={contact[item.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  {t(item.labelKey)}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
