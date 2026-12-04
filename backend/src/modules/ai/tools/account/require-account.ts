import { ForbiddenException } from '@nestjs/common';
import type { AccountAgentContext } from '../../agent/agent.types.js';

export const NO_ACCOUNT_MESSAGE =
  'No registered RedHope account is linked to this conversation. The person must be registered first.';

export function requireAccountUserId(ctx: AccountAgentContext): string {
  const { userId } = ctx.account;
  if (!userId) {
    throw new ForbiddenException(NO_ACCOUNT_MESSAGE);
  }
  return userId;
}
