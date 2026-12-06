import AppShell from "@/components/layout/AppShell";
import { SelectedMonthProvider } from "@/components/month/SelectedMonthProvider";
import OfflineProvider from "@/components/offline/OfflineProvider";
import OnboardingGate from "@/components/onboarding/OnboardingGate";
import PwaInstallProvider from "@/components/pwa/PwaInstallProvider";
import AddonGate from "@/components/subscriptions/AddonGate";
import SubscriptionGate from "@/components/subscriptions/SubscriptionGate";
import AppLayoutChrome from "@/components/layout/AppLayoutChrome";

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <OnboardingGate>
      <SubscriptionGate>
        <PwaInstallProvider>
          <OfflineProvider>
            <SelectedMonthProvider>
              <AppShell>
                <AppLayoutChrome>
                  <AddonGate>{children}</AddonGate>
                </AppLayoutChrome>
              </AppShell>
            </SelectedMonthProvider>
          </OfflineProvider>
        </PwaInstallProvider>
      </SubscriptionGate>
    </OnboardingGate>
  );
}
