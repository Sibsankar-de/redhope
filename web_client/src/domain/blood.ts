import type { BloodGroup } from "./types";

export const DONATION_COOLDOWN_DAYS = 90;

const COMPATIBLE_DONORS: Record<BloodGroup, readonly BloodGroup[]> = {
  O_NEG: ["O_NEG"],
  O_POS: ["O_NEG", "O_POS"],
  A_NEG: ["O_NEG", "A_NEG"],
  A_POS: ["O_NEG", "O_POS", "A_NEG", "A_POS"],
  B_NEG: ["O_NEG", "B_NEG"],
  B_POS: ["O_NEG", "O_POS", "B_NEG", "B_POS"],
  AB_NEG: ["O_NEG", "A_NEG", "B_NEG", "AB_NEG"],
  AB_POS: [
    "O_NEG",
    "O_POS",
    "A_NEG",
    "A_POS",
    "B_NEG",
    "B_POS",
    "AB_NEG",
    "AB_POS",
  ],
};

export function canDonorDonateTo(
  donorGroup: BloodGroup,
  recipientGroup: BloodGroup,
): boolean {
  return COMPATIBLE_DONORS[recipientGroup].includes(donorGroup);
}

export interface DonorEligibility {
  eligible: boolean;
  daysSinceLast: number | null;
  daysRemaining: number;
}

export function getDonorEligibility(
  lastDonationDate: string | null,
  referenceDate: Date = new Date(),
): DonorEligibility {
  if (!lastDonationDate) {
    return { eligible: true, daysSinceLast: null, daysRemaining: 0 };
  }

  const parsed = new Date(lastDonationDate);
  if (Number.isNaN(parsed.getTime())) {
    return { eligible: true, daysSinceLast: null, daysRemaining: 0 };
  }

  const diffMs = referenceDate.getTime() - parsed.getTime();
  const daysSinceLast = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.max(0, DONATION_COOLDOWN_DAYS - daysSinceLast);

  return {
    eligible: daysSinceLast >= DONATION_COOLDOWN_DAYS,
    daysSinceLast,
    daysRemaining,
  };
}
