import { Injectable, Logger } from '@nestjs/common';
import { settings } from '../../../config/settings.js';

export interface LlmCompletionInput {
  systemPrompt: string;
  userPrompt: string;
  language?: string;
}

@Injectable()
export class AiLlmProvider {
  private readonly logger = new Logger(AiLlmProvider.name);

  isConfigured(): boolean {
    return settings.AI_API_KEY.length > 0;
  }

  /**
   * Generates a natural-language response via the configured LLM provider.
   * Returns null when no API key is configured or on upstream failure so callers
   * can cleanly fall back to deterministic domain responses.
   */
  async generateText(input: LlmCompletionInput): Promise<string | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), settings.AI_TIMEOUT_MS);

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        settings.AI_MODEL,
      )}:generateContent?key=${encodeURIComponent(settings.AI_API_KEY)}`;

      const languageInstruction =
        input.language && input.language !== 'en'
          ? `Respond in language code "${input.language}".`
          : 'Respond in clear, simple English.';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: `${input.systemPrompt}\n${languageInstruction}` }],
          },
          contents: [{ role: 'user', parts: [{ text: input.userPrompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 512,
          },
        }),
      });

      if (!response.ok) {
        this.logger.warn(
          `LLM provider returned status ${response.status}; falling back to deterministic response`,
        );
        return null;
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const text = payload.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('')
        .trim();

      return text && text.length > 0 ? text : null;
    } catch (error) {
      this.logger.warn(
        `LLM provider request failed (${error instanceof Error ? error.message : 'unknown error'}); falling back to deterministic response`,
      );
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
