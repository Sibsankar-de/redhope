import { isToolCallPayload } from './textual-tool-calls.js';

const STRICT_RETRY_RULE =
  'IMPORTANT: Your previous attempt was rejected because it was a tool call, not an answer. No tools are available now. Reply with plain sentences for the user only.';

/**
 * Generates text meant for the user, never letting a tool-call payload
 * through: one stricter retry, then the deterministic fallback.
 * `generate` receives an extra system rule for the retry.
 */
export async function generateUserFacingText(
  generate: (extraRule: string | null) => Promise<string | null>,
  fallbackText: string,
): Promise<string> {
  for (const extraRule of [null, STRICT_RETRY_RULE]) {
    const text = await generate(extraRule);
    if (text && !isToolCallPayload(text)) {
      return text;
    }
  }
  return fallbackText;
}

export function withExtraRule(systemPrompt: string, extraRule: string | null): string {
  return extraRule ? `${systemPrompt}\n\n${extraRule}` : systemPrompt;
}

/** Characters that can open a tool-call payload; streamed text starting with them is held back. */
export function mayStartToolCallPayload(firstVisibleChar: string): boolean {
  return firstVisibleChar === '{' || firstVisibleChar === '[' || firstVisibleChar === '`' || firstVisibleChar === '<';
}
