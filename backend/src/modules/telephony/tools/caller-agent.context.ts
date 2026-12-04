import type { AccountAgentContext } from '../../ai/agent/agent.types.js';

/**
 * Context for one phone call. `account.userId` starts as the account matched
 * from the caller's number (or null) and is set by `register_caller` only.
 * `location` is the caller's remembered city for this call.
 */
export interface CallerAgentContext extends AccountAgentContext {
  readonly sessionId: string;
  readonly callerPhone: string;
  readonly language: string;
  readonly location: { city: string | null; state: string | null };
}
