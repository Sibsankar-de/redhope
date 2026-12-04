import { describe, expect, it, vi } from 'vitest';
import type { RequestsService } from '../../../requests/requests.service.js';
import type { AccountAgentContext } from '../../agent/agent.types.js';
import { ToolExecutor } from '../../agent/tool-executor.js';
import { createAccountRequestTools } from './account-request.tools.js';

const requestArgs = {
  patientName: 'Asha Roy',
  bloodGroup: 'O_POS',
  unitsRequired: 2,
  urgency: 'HIGH',
  address: 'SSKM Hospital',
  city: 'Kolkata',
  state: 'West Bengal',
  contactPhone: '+919876543210',
};

function setup(userId: string | null) {
  const requests = {
    createRequest: vi.fn().mockResolvedValue({ id: 'req-1', status: 'OPEN', ...requestArgs, shareCode: 'abc' }),
    getMyRequest: vi.fn(),
  };
  const ctx: AccountAgentContext = { account: { userId }, location: { city: 'Kolkata' } };
  const tools = createAccountRequestTools<AccountAgentContext>(requests as unknown as RequestsService);
  return { requests, ctx, tools };
}

const call = (name: string, args: unknown) => ({ id: name, name, arguments: JSON.stringify(args) });

describe('account request tools', () => {
  it('creates the request for the context account only after confirmation', async () => {
    const { requests, ctx, tools } = setup('user-1');
    const preview = new ToolExecutor(tools, ctx, []);
    expect((await preview.execute(call('create_blood_request', requestArgs))).status).toBe('awaiting_confirmation');
    expect(requests.createRequest).not.toHaveBeenCalled();

    const confirmed = new ToolExecutor(tools, ctx, preview.pendingActions);
    const step = await confirmed.execute(call('create_blood_request', requestArgs));
    expect(step.status).toBe('success');
    expect(requests.createRequest).toHaveBeenCalledWith('user-1', expect.objectContaining({ patientName: 'Asha Roy' }));
  });

  it('scopes lookups to the context account', async () => {
    const { requests, ctx, tools } = setup('user-1');
    requests.getMyRequest.mockResolvedValue({ id: 'req-9', responses: [] });
    await new ToolExecutor(tools, ctx, []).execute(call('get_my_blood_request', { requestId: 'req-9' }));
    expect(requests.getMyRequest).toHaveBeenCalledWith('user-1', 'req-9');
  });

  it('refuses account actions when no account is linked', async () => {
    const { requests, ctx, tools } = setup(null);
    const step = await new ToolExecutor(tools, ctx, []).execute(call('get_my_blood_request', { requestId: 'req-9' }));
    expect(step.status).toBe('failed');
    expect(step.error).toContain('No registered RedHope account');
    expect(requests.getMyRequest).not.toHaveBeenCalled();
  });
});
