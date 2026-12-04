import { Injectable, Logger } from '@nestjs/common';
import { AiLlmProvider } from '../providers/ai-llm.provider.js';
import type { AgentReplyInput } from './agent.types.js';
import { isToolCallPayload } from './textual-tool-calls.js';
import {
  generateUserFacingText,
  mayStartToolCallPayload,
  withExtraRule,
} from './user-facing-text.js';

const TEXT_REPLY_MAX_TOKENS = 900;
const TEXT_MODE_RULES =
  'TEXT RESPONSE RULES: Reply in clean, concise Markdown. Use short bullet lists or a small table only when comparing several items. Bold key numbers.';

export type StreamedTextReply =
  | { ok: true; text: string }
  | { ok: false; error: string };

/** End-stage composer for text delivery, buffered or streamed. */
@Injectable()
export class TextReplyService {
  private readonly logger = new Logger(TextReplyService.name);

  constructor(private readonly llm: AiLlmProvider) {}

  reply(input: AgentReplyInput): Promise<string> {
    return generateUserFacingText(
      (extraRule) =>
        this.llm.generateChat({
          systemPrompt: withExtraRule(`${input.systemPrompt}\n\n${TEXT_MODE_RULES}`, extraRule),
          messages: input.messages,
          language: input.language,
          maxTokens: TEXT_REPLY_MAX_TOKENS,
        }),
      input.fallbackText,
    );
  }

  /**
   * Streams the reply as it is generated. Output that starts like a tool-call
   * payload is held back until complete; if it is one, it is replaced by a
   * regenerated plain answer so a payload never reaches the client.
   */
  async replyStream(
    input: AgentReplyInput,
    onDelta: (text: string) => void,
  ): Promise<StreamedTextReply> {
    let text = '';
    let holding: boolean | null = null;
    try {
      for await (const chunk of this.llm.streamText({
        systemPrompt: `${input.systemPrompt}\n\n${TEXT_MODE_RULES}`,
        messages: input.messages,
        language: input.language,
        maxTokens: TEXT_REPLY_MAX_TOKENS,
      })) {
        text += chunk;
        if (holding === null) {
          const firstVisible = text.trimStart()[0];
          if (firstVisible === undefined) continue;
          holding = mayStartToolCallPayload(firstVisible);
          if (!holding) onDelta(text);
          continue;
        }
        if (!holding) onDelta(chunk);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(`Streaming reply failed (${message})`);
      return { ok: false, error: message };
    }

    if (holding && isToolCallPayload(text)) {
      this.logger.warn('Streamed reply was a tool-call payload; regenerating a plain answer');
      text = await this.reply(input);
    }
    if (holding) {
      onDelta(text);
    }

    return text.trim().length > 0
      ? { ok: true, text }
      : { ok: false, error: 'Empty LLM response' };
  }
}
