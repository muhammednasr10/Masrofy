import LegalDocumentLayout from "@/components/legal/LegalDocumentLayout";
import { privacySections } from "@/lib/legal/content";

export default function PrivacyPage() {
  return (
    <LegalDocumentLayout titleKey="legal.privacyTitle" sections={privacySections} />
  );
}
