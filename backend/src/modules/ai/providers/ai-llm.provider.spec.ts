import { beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMock, openRouterCtorMock, settingsMock } = vi.hoisted(() => {
  const send = vi.fn();
  const ctor = vi.fn(function OpenRouterMock() {
    return { chat: { send } };
  });
  const settings = {
    OPENROUTER_API_KEY: '',
    OPENROUTER_TEXT_MODEL: 'openrouter/free',
    AI_TIMEOUT_MS: 15_000,
  };
  return { sendMock: send, openRouterCtorMock: ctor, settingsMock: settings };
});

vi.mock('@openrouter/sdk', () => ({
  OpenRouter: openRouterCtorMock,
}));

vi.mock('../../../config/settings.js', () => ({
  settings: settingsMock,
}));

import { AiLlmProvider } from './ai-llm.provider.js';

describe('AiLlmProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    settingsMock.OPENROUTER_API_KEY = '';
    settingsMock.OPENROUTER_TEXT_MODEL = 'openrouter/free';
    settingsMock.AI_TIMEOUT_MS = 15_000;
  });

  it('returns null when OPENROUTER_API_KEY is not configured', async () => {
    const provider = new AiLlmProvider();

    expect(provider.isConfigured()).toBe(false);
    await expect(
      provider.generateText({
        systemPrompt: 'System',
        userPrompt: 'Hello',
      }),
    ).resolves.toBeNull();
    expect(openRouterCtorMock).not.toHaveBeenCalled();
  });

  it('calls OpenRouter chat.send with configured model and key', async () => {
    settingsMock.OPENROUTER_API_KEY = 'sk-or-v1-test';
    sendMock.mockResolvedValue({
      choices: [{ message: { content: '  Donate blood safely.  ' } }],
    });

    const provider = new AiLlmProvider();
    const result = await provider.generateText({
      systemPrompt: 'You are Jyoti.',
      userPrompt: 'Can I donate?',
      language: 'hi',
    });

    expect(result).toBe('Donate blood safely.');
    expect(openRouterCtorMock).toHaveBeenCalledWith({
      apiKey: 'sk-or-v1-test',
      timeoutMs: 15_000,
    });
    expect(sendMock).toHaveBeenCalledWith({
      chatRequest: {
        model: 'openrouter/free',
        messages: [
          {
            role: 'system',
            content:
              'You are Jyoti.\nRespond strictly in Hindi (hi) using its native script so text-to-speech speaks it naturally in Hindi.',
          },
          {
            role: 'user',
            content: 'Can I donate?',
          },
        ],
        temperature: 0.3,
        maxTokens: 512,
        stream: false,
      },
    });
  });

  it('falls back to null when OpenRouter throws', async () => {
    settingsMock.OPENROUTER_API_KEY = 'sk-or-v1-test';
    sendMock.mockRejectedValue(new Error('network error'));

    const provider = new AiLlmProvider();
    await expect(
      provider.generateText({
        systemPrompt: 'System',
        userPrompt: 'Hello',
      }),
    ).resolves.toBeNull();
  });

  it('generates a clean title via OpenRouter and falls back when unconfigured', async () => {
    const provider = new AiLlmProvider();
    await expect(provider.generateTitle('How many O- units?')).resolves.toBe(
      'How many O- units?',
    );

    settingsMock.OPENROUTER_API_KEY = 'sk-or-v1-test';
    sendMock.mockResolvedValue({
      choices: [{ message: { content: '"O- Negative Stock Check."' } }],
    });

    await expect(provider.generateTitle('How many O- units?')).resolves.toBe(
      'O- Negative Stock Check',
    );
  });

  it('streams text deltas from OpenRouter', async () => {
    settingsMock.OPENROUTER_API_KEY = 'sk-or-v1-test';
    async function* mockStream() {
      yield { choices: [{ delta: { content: '### Stock\n' } }] };
      yield { choices: [{ delta: { content: '- **O-**: 4 units' } }] };
    }
    sendMock.mockResolvedValue(mockStream());

    const provider = new AiLlmProvider();
    const chunks: string[] = [];
    for await (const chunk of provider.streamText({
      systemPrompt: 'You are Jyoti.',
      messages: [{ role: 'user', content: 'Check stock' }],
    })) {
      chunks.push(chunk);
    }

    expect(chunks).toEqual(['### Stock\n', '- **O-**: 4 units']);
  });
});
