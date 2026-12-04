import { Injectable, Logger } from '@nestjs/common';
import { OpenRouter } from '@openrouter/sdk';
import type { ChatMessages } from '@openrouter/sdk/models';
import { settings } from '../../../config/settings.js';

export interface LlmCompletionInput {
  systemPrompt: string;
  userPrompt: string;
  language?: string;
  maxTokens?: number;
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

export interface LlmToolCall {
  id: string;
  name: string;
  /** Raw JSON-encoded arguments exactly as the model produced them. */
  arguments: string;
}

export type LlmChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; toolCalls?: LlmToolCall[] }
  | { role: 'tool'; toolCallId: string; content: string };

export interface LlmToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmToolCompletionInput {
  messages: LlmChatMessage[];
  tools: LlmToolDefinition[];
  maxTokens?: number;
}

export interface LlmToolCompletion {
  content: string | null;
  toolCalls: LlmToolCall[];
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  bn: 'Bengali',
  ta: 'Tamil',
  te: 'Telugu',
  mr: 'Marathi',
  gu: 'Gujarati',
  kn: 'Kannada',
  ml: 'Malayalam',
  pa: 'Punjabi',
};

function buildLanguageInstruction(language?: string): string {
  if (!language || language === 'en') {
    return 'Respond in clear, simple English.';
  }
  const name = LANGUAGE_NAMES[language.toLowerCase()] ?? language;
  return `Respond strictly in ${name} (${language}) using its native script so text-to-speech speaks it naturally in ${name}.`;
}

function buildTtsAccent(language?: string): string {
  if (!language || language === 'en') {
    return 'Indian English accent';
  }
  const name = LANGUAGE_NAMES[language.toLowerCase()] ?? language;
  return `natural ${name} accent`;
}

type ChatContent = ChatMessages['content'];

function extractText(content: ChatContent | undefined): string {
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => (part.type === 'text' && 'text' in part ? part.text : ''))
      .join('');
  }
  return '';
}

function toSdkMessage(message: LlmChatMessage): ChatMessages {
  switch (message.role) {
    case 'assistant':
      return {
        role: 'assistant',
        content: message.content,
        ...(message.toolCalls && message.toolCalls.length > 0
          ? {
              toolCalls: message.toolCalls.map((call) => ({
                id: call.id,
                type: 'function' as const,
                function: { name: call.name, arguments: call.arguments },
              })),
            }
          : {}),
      };
    case 'tool':
      return {
        role: 'tool',
        toolCallId: message.toolCallId,
        content: message.content,
      };
    default:
      return { role: message.role, content: message.content };
  }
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
    return this.generateChat({
      systemPrompt: input.systemPrompt,
      messages: [{ role: 'user', content: input.userPrompt }],
      language: input.language,
      maxTokens: input.maxTokens,
    });
  }

  /**
   * Generates one non-streamed reply to a multi-turn conversation.
   * Returns null when unconfigured, on upstream failure, or on an empty reply.
   */
  async generateChat(input: LlmStreamInput): Promise<string | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const languageInstruction = buildLanguageInstruction(input.language);

    try {
      const result = await this.getClient().chat.send({
        chatRequest: {
          model: settings.OPENROUTER_TEXT_MODEL,
          messages: [
            {
              role: 'system',
              content: `${input.systemPrompt}\n${languageInstruction}`,
            },
            ...input.messages,
          ],
          temperature: 0.3,
          maxTokens: input.maxTokens ?? 512,
          stream: false,
        },
      });

      const text = extractText(result.choices?.[0]?.message?.content).trim();
      return text.length > 0 ? text : null;
    } catch (error) {
      this.logger.warn(
        `OpenRouter request failed (${error instanceof Error ? error.message : 'unknown error'}); falling back to deterministic response`,
      );
      return null;
    }
  }

  /**
   * Asks the model for its next step given the available tools.
   * Returns null when unconfigured or on upstream failure.
   */
  async completeWithTools(
    input: LlmToolCompletionInput,
  ): Promise<LlmToolCompletion | null> {
    if (!this.isConfigured()) {
      return null;
    }

    try {
      const result = await this.getClient().chat.send({
        chatRequest: {
          model: settings.OPENROUTER_TEXT_MODEL,
          messages: input.messages.map(toSdkMessage),
          tools: input.tools.map((tool) => ({
            type: 'function' as const,
            function: {
              name: tool.name,
              description: tool.description,
              parameters: tool.parameters,
            },
          })),
          toolChoice: 'auto',
          temperature: 0,
          maxTokens: input.maxTokens ?? 1024,
          stream: false,
        },
      });

      const message = result.choices?.[0]?.message;
      const content = extractText(message?.content).trim();
      return {
        content: content.length > 0 ? content : null,
        toolCalls: (message?.toolCalls ?? []).map((call) => ({
          id: call.id,
          name: call.function.name,
          arguments: call.function.arguments,
        })),
      };
    } catch (error) {
      this.logger.warn(
        `OpenRouter tool completion failed (${error instanceof Error ? error.message : 'unknown error'})`,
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
          model: settings.OPENROUTER_TEXT_MODEL,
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

      const rawTitle = extractText(result.choices?.[0]?.message?.content);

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

    const languageInstruction = buildLanguageInstruction(input.language);

    try {
      const stream = await this.getClient().chat.send({
        chatRequest: {
          model: settings.OPENROUTER_TEXT_MODEL,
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

  /**
   * Generates spoken audio for the given text using the configured OpenRouter TTS model.
   */
  async generateSpeech(
    text: string,
    language?: string,
  ): Promise<{ audioBase64: string; mimeType: string } | null> {
    const cleanText = text.trim();
    if (!this.isConfigured() || cleanText.length === 0) {
      return null;
    }

    const accent = buildTtsAccent(language);
    const ttsInstruction = `Always use the same consistent, gentle, warm Indian female voice with a ${accent}. Never switch to a male voice.`;
    const taggedInput = `[female, Indian female voice, gentle warm tone, ${accent}] ${cleanText}`;

    const primaryResult = await this.requestTtsAudio({
      model: settings.OPENROUTER_TTS_MODEL,
      input: taggedInput,
      response_format: 'mp3',
      speed: 1.1,
      seed: 2026,
      instructions: ttsInstruction,
    });

    if (primaryResult.audio) {
      return primaryResult.audio;
    }

    if (primaryResult.status === 400) {
      const fallbackResult = await this.requestTtsAudio({
        model: settings.OPENROUTER_TTS_MODEL,
        input: taggedInput,
        response_format: 'mp3',
      });
      return fallbackResult.audio;
    }

    return null;
  }

  async streamSpeechResponse(
    text: string,
    language?: string,
  ): Promise<globalThis.Response | null> {
    const cleanText = text.trim();
    if (!this.isConfigured() || cleanText.length === 0) {
      return null;
    }

    const accent = buildTtsAccent(language);
    const ttsInstruction = `Always use the same consistent, gentle, warm Indian female voice with a ${accent}. Never switch to a male voice.`;
    const taggedInput = `[female, Indian female voice, gentle warm tone, ${accent}] ${cleanText}`;

    const primary = await this.fetchSpeechResponse({
      model: settings.OPENROUTER_TTS_MODEL,
      input: taggedInput,
      response_format: 'mp3',
      speed: 1.1,
      seed: 2026,
      instructions: ttsInstruction,
    });
    if (primary?.ok) {
      return primary;
    }

    if (primary?.status === 400) {
      const fallback = await this.fetchSpeechResponse({
        model: settings.OPENROUTER_TTS_MODEL,
        input: taggedInput,
        response_format: 'mp3',
      });
      if (fallback?.ok) {
        return fallback;
      }
    }

    return null;
  }

  private async fetchSpeechResponse(
    payload: Record<string, unknown>,
  ): Promise<globalThis.Response | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), settings.AI_TIMEOUT_MS);

    try {
      const response = await fetch(
        'https://openrouter.ai/api/v1/audio/speech',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${settings.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        },
      );
      clearTimeout(timeout);
      if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        this.logger.warn(
          `OpenRouter TTS request failed with status ${response.status}${errorBody ? `: ${errorBody.slice(0, 300)}` : ''}`,
        );
      }
      return response;
    } catch (error) {
      clearTimeout(timeout);
      this.logger.warn(
        `OpenRouter TTS failed (${error instanceof Error ? error.message : 'unknown error'})`,
      );
      return null;
    }
  }

  private async requestTtsAudio(
    payload: Record<string, unknown>,
  ): Promise<{
    audio: { audioBase64: string; mimeType: string } | null;
    status?: number;
  }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), settings.AI_TIMEOUT_MS);

    try {
      const response = await fetch(
        'https://openrouter.ai/api/v1/audio/speech',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${settings.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        this.logger.warn(
          `OpenRouter TTS request failed with status ${response.status}${errorBody ? `: ${errorBody.slice(0, 300)}` : ''}`,
        );
        return { audio: null, status: response.status };
      }

      const contentType = response.headers.get('content-type') ?? '';
      const buf = Buffer.from(await response.arrayBuffer());
      if (buf.length === 0) {
        return { audio: null, status: response.status };
      }

      const mimeType = contentType.startsWith('audio/')
        ? (contentType.split(';')[0] ?? 'audio/mpeg')
        : 'audio/mpeg';

      return {
        audio: {
          audioBase64: buf.toString('base64'),
          mimeType,
        },
        status: response.status,
      };
    } catch (error) {
      this.logger.warn(
        `OpenRouter TTS failed (${error instanceof Error ? error.message : 'unknown error'})`,
      );
      return { audio: null };
    } finally {
      clearTimeout(timeout);
    }
  }
}
