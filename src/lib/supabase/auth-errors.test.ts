import { describe, expect, it } from "vitest";
import { resolveAuthFeedback, translateAuthError } from "@/lib/supabase/auth-errors";
import { getSupabaseUrlValidationError } from "@/lib/supabase/env";

describe("supabase auth errors", () => {
  it("maps known supabase auth messages to keys", () => {
    expect(translateAuthError("Invalid login credentials")).toBe("auth.errInvalidCredentials");
    expect(translateAuthError("Email not confirmed")).toBe("auth.errEmailNotConfirmed");
    expect(translateAuthError("Failed to fetch")).toBe("auth.errNetwork");
  });

  it("resolves keys through a translator", () => {
    const t = (key: string) => (key === "auth.errInvalidCredentials" ? "bad login" : key);
    expect(resolveAuthFeedback("Invalid login credentials", t)).toBe("bad login");
  });

  it("validates supabase URLs with message keys", () => {
    expect(getSupabaseUrlValidationError(undefined)).toBe("auth.errUrlMissing");
    expect(getSupabaseUrlValidationError("https://x.supabase.co/rest/v1")).toBe(
      "auth.errUrlHasRestPath",
    );
    expect(getSupabaseUrlValidationError("https://masrofy.vercel.app")).toBe(
      "auth.errUrlNotSupabase",
    );
    expect(getSupabaseUrlValidationError("https://abc.supabase.co")).toBeNull();
  });
});
