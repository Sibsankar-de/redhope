import { describe, expect, it, vi } from 'vitest';
import { BloodGroup, UserRole, VerificationStatus } from '../../../../generated/prisma/client.js';
import type { CampsService } from '../../../camps/camps.service.js';
import type { InventoryService } from '../../../inventory/inventory.service.js';
import { STAFF_ROLE_PERMISSIONS } from '../../../organizations/organization-access.service.js';
import type { RequestsService } from '../../../requests/requests.service.js';
import { ToolExecutor } from '../../agent/tool-executor.js';
import type { JyotiOrgService } from '../../jyoti-org.service.js';
import type { OrgAgentContext } from './org-agent.context.js';
import { createOrgTools } from './org.tools.js';

function contextFor(role: keyof typeof STAFF_ROLE_PERMISSIONS): OrgAgentContext {
  return {
    actor: { id: 'staff-1', email: null, role: UserRole.ORGANIZATION, isActive: true },
    access: {
      organization: {
        id: 'org-1',
        name: 'Hope',
        verificationStatus: VerificationStatus.VERIFIED,
        city: 'Kolkata',
        state: 'WB',
        ownerId: 'owner-1',
      },
      staffRole: role,
      permissions: STAFF_ROLE_PERMISSIONS[role],
    },
    location: { city: 'Kolkata' },
  };
}

function setup() {
  const updateOrganizationInventory = vi.fn().mockResolvedValue({
    bloodGroup: BloodGroup.O_POS,
    unitsAvailable: 12,
    status: 'AVAILABLE',
  });
  const tools = createOrgTools({
    insights: {} as JyotiOrgService,
    requests: {} as RequestsService,
    inventory: { updateOrganizationInventory } as unknown as InventoryService,
    camps: {} as CampsService,
  });
  return { tools, updateOrganizationInventory };
}

describe('organization agent tools', () => {
  it('offers each tool only to staff roles holding its permission', () => {
    const { tools } = setup();
    const names = (role: keyof typeof STAFF_ROLE_PERMISSIONS) =>
      new ToolExecutor(tools, contextFor(role), []).availableTools.map((t) => t.name);

    expect(names('OWNER')).toEqual(expect.arrayContaining(['update_blood_inventory', 'respond_to_blood_request']));
    expect(names('STAFF')).not.toContain('update_blood_inventory');
    expect(names('STAFF')).not.toContain('respond_to_blood_request');
    expect(names('INVENTORY_MANAGER')).toContain('update_blood_inventory');
    expect(names('INVENTORY_MANAGER')).not.toContain('respond_to_blood_request');
  });

  it('updates inventory only for the context organization once confirmed', async () => {
    const { tools, updateOrganizationInventory } = setup();
    const args = { bloodGroup: BloodGroup.O_POS, unitsAvailable: 12, reason: 'Camp collection' };
    const executor = new ToolExecutor(tools, contextFor('INVENTORY_MANAGER'), [
      { tool: 'update_blood_inventory', args },
    ]);

    const step = await executor.execute({
      id: '1',
      name: 'update_blood_inventory',
      arguments: JSON.stringify(args),
    });

    expect(step.status).toBe('success');
    expect(updateOrganizationInventory).toHaveBeenCalledWith('org-1', 'staff-1', BloodGroup.O_POS, {
      unitsAvailable: 12,
      reason: 'Camp collection',
    });
  });

  it('rejects an attempt to target another organization through arguments', async () => {
    const { tools, updateOrganizationInventory } = setup();
    const executor = new ToolExecutor(tools, contextFor('OWNER'), []);
    const step = await executor.execute({
      id: '1',
      name: 'update_blood_inventory',
      arguments: JSON.stringify({ bloodGroup: 'O_POS', unitsAvailable: 1, reason: 'x y z', organizationId: 'org-2' }),
    });
    expect(step.status).toBe('failed');
    expect(updateOrganizationInventory).not.toHaveBeenCalled();
  });
});
