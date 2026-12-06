import { LEGAL_CONTACT_EMAIL } from "@/lib/legal";
import { getSupportWhatsAppNumber } from "@/lib/support/whatsapp";

export type SupportContact = {
  email: string;
  phone: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  xUrl: string;
};

export type SupportContactRow = {
  support_email?: string | null;
  support_phone?: string | null;
  support_facebook_url?: string | null;
  support_instagram_url?: string | null;
  support_tiktok_url?: string | null;
  support_x_url?: string | null;
};

export const EMPTY_SUPPORT_CONTACT: SupportContact = {
  email: "",
  phone: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  xUrl: "",
};

export function buildSupportContactDraft(row?: SupportContactRow | null): SupportContact {
  return {
    email: row?.support_email?.trim() || "",
    phone: (row?.support_phone ?? "").replace(/\D/g, ""),
    facebookUrl: row?.support_facebook_url?.trim() || "",
    instagramUrl: row?.support_instagram_url?.trim() || "",
    tiktokUrl: row?.support_tiktok_url?.trim() || "",
    xUrl: row?.support_x_url?.trim() || "",
  };
}

export function buildSupportContact(row?: SupportContactRow | null): SupportContact {
  const draft = buildSupportContactDraft(row);
  const envPhone = getSupportWhatsAppNumber();

  return {
    ...draft,
    email: draft.email || LEGAL_CONTACT_EMAIL,
    phone: draft.phone || envPhone,
  };
}
