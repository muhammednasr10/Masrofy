"use client";

import GuideWelcomeRedirect from "@/components/guide/GuideWelcomeRedirect";
import { TourProvider } from "@/components/guide/TourProvider";
import { OnboardingProvider } from "@/components/onboarding/OnboardingProvider";
import { AddonAccessProvider } from "@/components/subscriptions/AddonAccessProvider";

/**
 * Soft onboarding only: the blocking wizard is not mounted.
 * First-run UX lives in the User Guide (checklist + goal tours + optional full tour).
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
