"use client";

import GuideWelcomeRedirect from "@/components/guide/GuideWelcomeRedirect";
import { TourProvider } from "@/components/guide/TourProvider";
import { OnboardingProvider } from "@/components/onboarding/OnboardingProvider";
import { AddonAccessProvider } from "@/components/subscriptions/AddonAccessProvider";

/**
 * Soft onboarding: the blocking wizard is no longer forced.
 * First-run UX lives in the User Guide (welcome + checklist + tour).
 * OnboardingProvider remains available for any legacy helpers.
 */
export default function OnboardingGate({ children }: { children: React.ReactNode }) {
  return (
    <OnboardingProvider>
      <AddonAccessProvider>
        <TourProvider>
          {children}
          <GuideWelcomeRedirect />
        </TourProvider>
      </AddonAccessProvider>
    </OnboardingProvider>
  );
}
