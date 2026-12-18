type Translate = (key: string, params?: Record<string, string | number>) => string;

/** Translate `namespace.key` or `namespace.key|p1|p2` when the message starts with prefix. */
export function translatePrefixedFeedback(
  message: string,
  prefix: string,
  t: Translate,
  paramMap?: (key: string, params: string[]) => Record<string, string | number> | null,
) {
  if (!message.startsWith(prefix)) {
    return message;
  }

  const [key, ...params] = message.split("|");
  const mapped = paramMap?.(key, params);
  return mapped ? t(key, mapped) : t(key);
}
