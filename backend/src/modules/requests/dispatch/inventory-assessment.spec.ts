import { describe, expect, it } from 'vitest';
import { BloodGroup } from '../../../generated/prisma/client.js';
import { compatibleDonorGroups } from '../../../common/blood/blood-compatibility.js';
import { assessInventory, shouldAlertDonors } from './inventory-assessment.js';

describe('compatibleDonorGroups', () => {
  it('lists the recipient group first, then safe sources', () => {
    expect(compatibleDonorGroups(BloodGroup.A_POS)).toEqual([
      BloodGroup.A_POS,
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.A_NEG,
    ]);
    expect(compatibleDonorGroups(BloodGroup.O_NEG)).toEqual([BloodGroup.O_NEG]);
  });
});

describe('assessInventory', () => {
  const stocks = [
    { organizationId: 'org-1', stock: [{ bloodGroup: BloodGroup.O_NEG, unitsAvailable: 1 }, { bloodGroup: BloodGroup.B_POS, unitsAvailable: 9 }] },
    { organizationId: 'org-2', stock: [{ bloodGroup: BloodGroup.A_POS, unitsAvailable: 2 }] },
  ];

  it('counts only groups the recipient can receive', () => {
    const result = assessInventory(BloodGroup.A_POS, 3, stocks);
    expect(result.status).toBe('AVAILABLE');
    expect(result.compatibleUnitsByOrganization.get('org-1')).toBe(1);
    expect(result.compatibleUnitsByOrganization.get('org-2')).toBe(2);
  });

  it('reports partial and unavailable stock', () => {
    expect(assessInventory(BloodGroup.A_POS, 5, stocks).status).toBe('PARTIAL');
    expect(assessInventory(BloodGroup.O_NEG, 2, stocks)).toMatchObject({ status: 'PARTIAL', totalCompatibleUnits: 1 });
    expect(assessInventory(BloodGroup.AB_NEG, 1, [stocks[1]!]).status).toBe('UNAVAILABLE');
  });

  it('alerts donors only when stock falls short under the default policy', () => {
    expect(shouldAlertDonors('WHEN_SHORT', 'AVAILABLE')).toBe(false);
    expect(shouldAlertDonors('WHEN_SHORT', 'PARTIAL')).toBe(true);
    expect(shouldAlertDonors('ALWAYS', 'AVAILABLE')).toBe(true);
    expect(shouldAlertDonors('NEVER', 'UNAVAILABLE')).toBe(false);
  });
});
