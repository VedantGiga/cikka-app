/**
 * Application Status Constants
 */

export const ONBOARDING_STATUS = {
  INCOMPLETE: "INCOMPLETE",
  SUBMITTED: "SUBMITTED",
  UNDER_REVIEW: "UNDER_REVIEW",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
} as const;

export type OnboardingStatusType = keyof typeof ONBOARDING_STATUS;
