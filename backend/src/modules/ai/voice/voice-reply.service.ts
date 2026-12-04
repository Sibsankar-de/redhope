import { Injectable } from '@nestjs/common';
import {
  generateUserFacingText,
  withExtraRule,
} from '../agent/user-facing-text.js';
import { VOICE_MODE_RULES } from '../domain/jyoti-prompts.js';
import {
  AiLlmProvider,
  type LlmStreamMessage,
} from '../providers/ai-llm.provider.js';

const SPOKEN_REPLY_MAX_TOKENS = 220;

export interface SpokenReplyInput {
  systemPrompt: string;
  messages: LlmStreamMessage[];
  language: string;
  /** Spoken when the language model cannot produce a reply. */
  fallbackText: string;
}

export interface SpokenReply {
  text: string;
  audioBase64: string | null;
  audioMimeType: string | null;
}

export interface StreamedSpokenReply {
  text: string;
  /** Upstream audio response to pipe to the client, or null when TTS is unavailable. */
  audio: globalThis.Response | null;
}

/**
 * Reusable "LLM + TTS" reply: the language model writes a short reply suited
 * for speech, then the TTS model voices it in the requested language.
 */
@Injectable()
export class VoiceReplyService {
  constructor(private readonly llm: AiLlmProvider) {}

  composeSpokenText(input: SpokenReplyInput): Promise<string> {
    return generateUserFacingText(
      (extraRule) =>
        this.llm.generateChat({
          systemPrompt: withExtraRule(`${input.systemPrompt}\n\n${VOICE_MODE_RULES}`, extraRule),
          messages: input.messages,
          language: input.language,
          maxTokens: SPOKEN_REPLY_MAX_TOKENS,
        }),
      input.fallbackText,
    );
  }

  async reply(input: SpokenReplyInput): Promise<SpokenReply> {
    const text = await this.composeSpokenText(input);
    const speech = await this.llm.generateSpeech(text, input.language);
    return {
      text,
      audioBase64: speech?.audioBase64 ?? null,
      audioMimeType: speech?.mimeType ?? null,
    };
  }

  async replyStream(input: SpokenReplyInput): Promise<StreamedSpokenReply> {
    const text = await this.composeSpokenText(input);
    const audio = await this.llm.streamSpeechResponse(text, input.language);
    return { text, audio };
  }
}
