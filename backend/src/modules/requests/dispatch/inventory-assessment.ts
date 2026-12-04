import { compatibleDonorGroups } from '../../../common/blood/blood-compatibility.js';
import {
  InventoryMatchStatus,
  type BloodGroup,
} from '../../../generated/prisma/client.js';

export interface OrganizationStock {
  organizationId: string;
  stock: ReadonlyArray<{ bloodGroup: BloodGroup; unitsAvailable: number }>;
}

export interface InventoryAssessment {
  status: Exclude<InventoryMatchStatus, 'PENDING'>;
  unitsNeeded: number;
  totalCompatibleUnits: number;
  compatibleUnitsByOrganization: ReadonlyMap<string, number>;
}

/**
 * Whether nearby stock that the recipient can safely receive covers the
 * outstanding units, counting every organization's compatible groups.
 */
export function assessInventory(
  recipient: BloodGroup,
  unitsNeeded: number,
  organizations: readonly OrganizationStock[],
): InventoryAssessment {
  const compatible = new Set(compatibleDonorGroups(recipient));
  const compatibleUnitsByOrganization = new Map(
    organizations.map((org) => [
      org.organizationId,
      org.stock
        .filter((item) => compatible.has(item.bloodGroup))
        .reduce((sum, item) => sum + Math.max(0, item.unitsAvailable), 0),
    ]),
  );
  const totalCompatibleUnits = [...compatibleUnitsByOrganization.values()].reduce(
    (sum, units) => sum + units,
    0,
  );

  const status =
    totalCompatibleUnits >= unitsNeeded
      ? InventoryMatchStatus.AVAILABLE
      : totalCompatibleUnits > 0
        ? InventoryMatchStatus.PARTIAL
        : InventoryMatchStatus.UNAVAILABLE;

  return { status, unitsNeeded, totalCompatibleUnits, compatibleUnitsByOrganization };
}

/** When donors are alerted for a dispatch. */
export type DonorAlertPolicy = 'WHEN_SHORT' | 'ALWAYS' | 'NEVER';

const DONOR_ALERT_RULES: Record<DonorAlertPolicy, (status: InventoryAssessment['status']) => boolean> = {
  WHEN_SHORT: (status) => status !== InventoryMatchStatus.AVAILABLE,
  ALWAYS: () => true,
  NEVER: () => false,
};

export function shouldAlertDonors(
  policy: DonorAlertPolicy,
  status: InventoryAssessment['status'],
): boolean {
  return DONOR_ALERT_RULES[policy](status);
}
