import { readPublicEnv } from "@/lib/public-env";

type WhatsAppSupportMessageOptions = {
  email?: string;
  fullName?: string;
};

export function getSupportWhatsAppNumber() {
  const raw = readPublicEnv("NEXT_PUBLIC_SUPPORT_WHATSAPP") ?? "";
  return raw.replace(/\D/g, "");
}

export function buildWhatsAppSupportMessage(options: WhatsAppSupportMessageOptions = {}) {
  const lines = ["مرحباً، أحتاج دعم فني في تطبيق Masrofy (مصروفي)."];

  if (options.fullName?.trim()) {
    lines.push(`الاسم: ${options.fullName.trim()}`);
  }

  if (options.email?.trim()) {
    lines.push(`البريد: ${options.email.trim()}`);
  }

  lines.push("الرسالة:");
  return lines.join("\n");
}

export function getWhatsAppSupportUrl(
  options: WhatsAppSupportMessageOptions & { phone?: string } = {},
) {
  const phone = (options.phone ?? "").replace(/\D/g, "") || getSupportWhatsAppNumber();

  if (!phone) {
    return null;
  }

  const message = encodeURIComponent(buildWhatsAppSupportMessage(options));
  return `https://wa.me/${phone}?text=${message}`;
}
