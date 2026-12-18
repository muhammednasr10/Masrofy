export type LegalSection = {
  id: string;
  titleKey: string;
  paragraphKeys: string[];
  bulletKeys?: string[];
};

export const LEGAL_CONTACT_EMAIL = "support@masrofy.app";

export const privacySections: LegalSection[] = [
  {
    id: "intro",
    titleKey: "legal.privacy.introTitle",
    paragraphKeys: ["legal.privacy.introP1", "legal.privacy.introP2"],
  },
  {
    id: "data-collected",
    titleKey: "legal.privacy.dataTitle",
    paragraphKeys: ["legal.privacy.dataP1"],
    bulletKeys: [
      "legal.privacy.dataB1",
      "legal.privacy.dataB2",
      "legal.privacy.dataB3",
      "legal.privacy.dataB4",
      "legal.privacy.dataB5",
    ],
  },
  {
    id: "usage",
    titleKey: "legal.privacy.usageTitle",
    paragraphKeys: ["legal.privacy.usageP1"],
    bulletKeys: [
      "legal.privacy.usageB1",
      "legal.privacy.usageB2",
      "legal.privacy.usageB3",
      "legal.privacy.usageB4",
    ],
  },
  {
    id: "storage",
    titleKey: "legal.privacy.storageTitle",
    paragraphKeys: [
      "legal.privacy.storageP1",
      "legal.privacy.storageP2",
      "legal.privacy.storageP3",
    ],
  },
  {
    id: "sharing",
    titleKey: "legal.privacy.sharingTitle",
    paragraphKeys: [
      "legal.privacy.sharingP1",
      "legal.privacy.sharingP2",
      "legal.privacy.sharingP3",
    ],
  },
  {
    id: "retention",
    titleKey: "legal.privacy.retentionTitle",
    paragraphKeys: [
      "legal.privacy.retentionP1",
      "legal.privacy.retentionP2",
      "legal.privacy.retentionP3",
    ],
  },
  {
    id: "rights",
    titleKey: "legal.privacy.rightsTitle",
    paragraphKeys: ["legal.privacy.rightsP1"],
    bulletKeys: [
      "legal.privacy.rightsB1",
      "legal.privacy.rightsB2",
      "legal.privacy.rightsB3",
      "legal.privacy.rightsB4",
    ],
  },
  {
    id: "cookies",
    titleKey: "legal.privacy.cookiesTitle",
    paragraphKeys: ["legal.privacy.cookiesP1", "legal.privacy.cookiesP2"],
  },
  {
    id: "children",
    titleKey: "legal.privacy.childrenTitle",
    paragraphKeys: ["legal.privacy.childrenP1"],
  },
  {
    id: "changes",
    titleKey: "legal.privacy.changesTitle",
    paragraphKeys: ["legal.privacy.changesP1", "legal.privacy.changesP2"],
  },
  {
    id: "contact",
    titleKey: "legal.privacy.contactTitle",
    paragraphKeys: ["legal.privacy.contactP1"],
  },
];

export const termsSections: LegalSection[] = [
  {
    id: "acceptance",
    titleKey: "legal.terms.acceptanceTitle",
    paragraphKeys: ["legal.terms.acceptanceP1"],
  },
  {
    id: "service",
    titleKey: "legal.terms.serviceTitle",
    paragraphKeys: ["legal.terms.serviceP1"],
  },
  {
    id: "account",
    titleKey: "legal.terms.accountTitle",
    paragraphKeys: ["legal.terms.accountP1"],
    bulletKeys: [
      "legal.terms.accountB1",
      "legal.terms.accountB2",
      "legal.terms.accountB3",
      "legal.terms.accountB4",
    ],
  },
  {
    id: "acceptable-use",
    titleKey: "legal.terms.useTitle",
    paragraphKeys: ["legal.terms.useP1"],
    bulletKeys: [
      "legal.terms.useB1",
      "legal.terms.useB2",
      "legal.terms.useB3",
      "legal.terms.useB4",
    ],
  },
  {
    id: "financial",
    titleKey: "legal.terms.financialTitle",
    paragraphKeys: [
      "legal.terms.financialP1",
      "legal.terms.financialP2",
      "legal.terms.financialP3",
    ],
  },
  {
    id: "friends",
    titleKey: "legal.terms.friendsTitle",
    paragraphKeys: ["legal.terms.friendsP1", "legal.terms.friendsP2"],
  },
  {
    id: "availability",
    titleKey: "legal.terms.availabilityTitle",
    paragraphKeys: ["legal.terms.availabilityP1", "legal.terms.availabilityP2"],
  },
  {
    id: "liability",
    titleKey: "legal.terms.liabilityTitle",
    paragraphKeys: ["legal.terms.liabilityP1", "legal.terms.liabilityP2"],
  },
  {
    id: "termination",
    titleKey: "legal.terms.terminationTitle",
    paragraphKeys: ["legal.terms.terminationP1", "legal.terms.terminationP2"],
  },
  {
    id: "changes",
    titleKey: "legal.terms.changesTitle",
    paragraphKeys: ["legal.terms.changesP1", "legal.terms.changesP2"],
  },
  {
    id: "law",
    titleKey: "legal.terms.lawTitle",
    paragraphKeys: ["legal.terms.lawP1"],
  },
  {
    id: "contact",
    titleKey: "legal.terms.contactTitle",
    paragraphKeys: ["legal.terms.contactP1"],
  },
];
