/**
 * Study-level configuration. Researcher details come from environment variables so that
 * nothing about the researchers is invented in code.
 */
export const CONSENT_VERSION = "2026-12-v1"; // Increment whenever the consent text changes.

export const researcherContact = {
  name: process.env.NEXT_PUBLIC_RESEARCHER_NAME?.trim() ?? "",
  email: process.env.NEXT_PUBLIC_RESEARCHER_EMAIL?.trim() ?? "",
  institution: process.env.NEXT_PUBLIC_RESEARCHER_INSTITUTION?.trim() ?? "",
};

export const isResearcherContactConfigured = Boolean(researcherContact.name && researcherContact.email && researcherContact.institution);
