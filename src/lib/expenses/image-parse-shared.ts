const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const IMAGE_PARSE_MAX_BYTES = 4 * 1024 * 1024;

export function isAllowedImageType(mime: string) {
  return ALLOWED_IMAGE_TYPES.has(mime.toLowerCase());
}

export function validateImageUpload(input: { type: string; size: number }) {
  if (!isAllowedImageType(input.type || "")) {
    return "نوع الصورة غير مدعوم. استخدم JPEG أو PNG أو WebP.";
  }

  if (!(input.size > 0)) {
    return "ملف الصورة فاضي.";
  }

  if (input.size > IMAGE_PARSE_MAX_BYTES) {
    return "الصورة كبيرة أوي (الحد 4 ميجا).";
  }

  return null;
}
