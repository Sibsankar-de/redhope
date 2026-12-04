import { BloodGroup } from '../../generated/prisma/client.js';

/** Red cell compatibility between ABO/Rh groups. */
export const BLOOD_COMPATIBILITY: Record<
  BloodGroup,
  { canDonateTo: readonly BloodGroup[]; canReceiveFrom: readonly BloodGroup[] }
> = {
  [BloodGroup.O_NEG]: {
    canDonateTo: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG],
  },
  [BloodGroup.O_POS]: {
    canDonateTo: [
      BloodGroup.O_POS,
      BloodGroup.A_POS,
      BloodGroup.B_POS,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG, BloodGroup.O_POS],
  },
  [BloodGroup.A_NEG]: {
    canDonateTo: [
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG, BloodGroup.A_NEG],
  },
  [BloodGroup.A_POS]: {
    canDonateTo: [BloodGroup.A_POS, BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
    ],
  },
  [BloodGroup.B_NEG]: {
    canDonateTo: [
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG, BloodGroup.B_NEG],
  },
  [BloodGroup.B_POS]: {
    canDonateTo: [BloodGroup.B_POS, BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
    ],
  },
  [BloodGroup.AB_NEG]: {
    canDonateTo: [BloodGroup.AB_NEG, BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.A_NEG,
      BloodGroup.B_NEG,
      BloodGroup.AB_NEG,
    ],
  },
  [BloodGroup.AB_POS]: {
    canDonateTo: [BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
  },
};

/** Groups a recipient of `recipient` can safely receive red cells from, own group first. */
export function compatibleDonorGroups(recipient: BloodGroup): BloodGroup[] {
  const sources = BLOOD_COMPATIBILITY[recipient].canReceiveFrom;
  return [recipient, ...sources.filter((group) => group !== recipient)];
}
