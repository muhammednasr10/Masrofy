import LegalDocumentLayout from "@/components/legal/LegalDocumentLayout";
import { termsSections } from "@/lib/legal/content";

export default function TermsPage() {
  return <LegalDocumentLayout titleKey="legal.termsTitle" sections={termsSections} />;
}
