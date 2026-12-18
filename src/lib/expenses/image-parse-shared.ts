const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const IMAGE_PARSE_MAX_BYTES = 4 * 1024 * 1024;

export function isAllowedImageType(mime: string) {
  return ALLOWED_IMAGE_TYPES.has(mime.toLowerCase());
}

export function validateImageUpload(input: { type: string; size: number }) {
  if (!isAllowedImageType(input.type || "")) {
    return "expenses.errImageType";
  }

  if (!(input.size > 0)) {
    return "expenses.errImageEmpty";
  }

  if (input.size > IMAGE_PARSE_MAX_BYTES) {
    return "expenses.errImageTooLarge";
  }

  return null;
}
