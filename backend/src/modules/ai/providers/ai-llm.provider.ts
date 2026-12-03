import { Injectable, Logger } from '@nestjs/common';
import { OpenRouter } from '@openrouter/sdk';
import { settings } from '../../../config/settings.js';

export interface LlmCompletionInput {
  systemPrompt: string;
  userPrompt: string;
  language?: string;
}

export interface LlmStreamMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmStreamInput {
  systemPrompt: string;
  messages: LlmStreamMessage[];
  language?: string;
  maxTokens?: number;
}

function buildFallbackTitle(firstMessage: string): string {
  const clean = firstMessage.trim().replace(/\s+/g, ' ');
  if (!clean) return 'New Chat';
  return clean.length <= 56 ? clean : `${clean.slice(0, 53)}...`;
}

@Injectable()
export class AiLlmProvider {
  private readonly logger = new Logger(AiLlmProvider.name);
  private client: OpenRouter | null = null;

  isConfigured(): boolean {
    return settings.OPENROUTER_API_KEY.length > 0;
  }

  private getClient(): OpenRouter {
    if (!this.client) {
      this.client = new OpenRouter({
        apiKey: settings.OPENROUTER_API_KEY,
        timeoutMs: settings.AI_TIMEOUT_MS,
      });
    }
    return this.client;
  }

  /**
   * Generates a natural-language response via OpenRouter.
   * Returns null when no API key is configured or on upstream failure so callers
   * can cleanly fall back to deterministic domain responses.
   */
  async generateText(input: LlmCompletionInput): Promise<string | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const languageInstruction =
      input.language && input.language !== 'en'
        ? `Respond in language code "${input.language}".`
        : 'Respond in clear, simple English.';

    try {
      const result = await this.getClient().chat.send({
        chatRequest: {
          model: settings.OPENROUTER_MODEL,
          messages: [
            {
              role: 'system',
              content: `${input.systemPrompt}\n${languageInstruction}`,
            },
            {
              role: 'user',
              content: input.userPrompt,
            },
          ],
          temperature: 0.3,
          maxTokens: 512,
          stream: false,
        },
      });

      const content = result.choices?.[0]?.message?.content;
      const text =
        typeof content === 'string'
          ? content.trim()
          : Array.isArray(content)
            ? content
                .map((part) =>
                  part.type === 'text' && 'text' in part ? part.text : '',
                )
                .join('')
                .trim()
            : '';

      return text.length > 0 ? text : null;
    } catch (error) {
      this.logger.warn(
        `OpenRouter request failed (${error instanceof Error ? error.message : 'unknown error'}); falling back to deterministic response`,
      );
      return null;
    }
  }

  /**
   * Generates a concise 3-6 word chat room title for a new conversation.
   */
  async generateTitle(firstMessage: string): Promise<string> {
    const fallback = buildFallbackTitle(firstMessage);
    if (!this.isConfigured()) {
      return fallback;
    }

    try {
      const result = await this.getClient().chat.send({
        chatRequest: {
          model: settings.OPENROUTER_MODEL,
          messages: [
            {
              role: 'system',
              content:
                'Generate a concise 3 to 6 word title for a blood bank operations chat based on the first user message. Output only the plain title text without quotes, markdown, or trailing punctuation.',
            },
            {
              role: 'user',
              content: firstMessage.slice(0, 500),
            },
          ],
          temperature: 0.2,
          maxTokens: 24,
          stream: false,
        },
      });

      const content = result.choices?.[0]?.message?.content;
      const rawTitle =
        typeof content === 'string'
          ? content
          : Array.isArray(content)
            ? content
                .map((part) =>
                  part.type === 'text' && 'text' in part ? part.text : '',
                )
                .join('')
            : '';

      const cleaned = rawTitle
        .replace(/^["'`#\s]+|["'`.\s]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      return cleaned.length > 0 ? cleaned.slice(0, 80) : fallback;
    } catch (error) {
      this.logger.warn(
        `OpenRouter title generation failed (${error instanceof Error ? error.message : 'unknown error'}); using fallback title`,
      );
      return fallback;
    }
  }

  /**
   * Streams markdown text chunks from OpenRouter.
   * Throws when unconfigured or when the upstream stream fails.
   */
  async *streamText(input: LlmStreamInput): AsyncGenerator<string> {
    if (!this.isConfigured()) {
      throw new Error('OpenRouter API key is not configured.');
    }

    const languageInstruction =
      input.language && input.language !== 'en'
        ? `Respond in language code "${input.language}".`
        : 'Respond in clear, simple English.';

    try {
      const stream = await this.getClient().chat.send({
        chatRequest: {
          model: settings.OPENROUTER_MODEL,
          messages: [
            {
              role: 'system',
              content: `${input.systemPrompt}\n${languageInstruction}`,
            },
            ...input.messages,
          ],
          temperature: 0.3,
          maxTokens: input.maxTokens ?? 1024,
          stream: true,
        },
      });

      for await (const chunk of stream) {
        const delta = chunk.choices?.[0]?.delta?.content;
        if (typeof delta === 'string' && delta.length > 0) {
          yield delta;
        }
      }
    } catch (error) {
      this.logger.warn(
        `OpenRouter streaming failed (${error instanceof Error ? error.message : 'unknown error'})`,
      );
      throw error;
    }
  }
}
