type PublicEnvBag = Record<string, string | undefined>;

function readViteEnvBag(): PublicEnvBag {
  try {
    const env = import.meta.env as PublicEnvBag | undefined;
    return env && typeof env === "object" ? env : {};
  } catch {
    return {};
  }
}

const viteEnv = readViteEnvBag();

const publicEnv = {
  NEXT_PUBLIC_SUPABASE_URL: viteEnv.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: viteEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL: viteEnv.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPPORT_WHATSAPP: viteEnv.NEXT_PUBLIC_SUPPORT_WHATSAPP,
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: viteEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
  NEXT_PUBLIC_SENTRY_DSN: viteEnv.NEXT_PUBLIC_SENTRY_DSN,
  NEXT_PUBLIC_VERCEL_ENV: viteEnv.NEXT_PUBLIC_VERCEL_ENV,
} as const;

export type PublicEnvName = keyof typeof publicEnv;

function readProcessEnv(name: string) {
  if (typeof process === "undefined" || !process.env) {
    return undefined;
  }

  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

export function readPublicEnv(name: PublicEnvName) {
  return readProcessEnv(name) ?? publicEnv[name];
}
