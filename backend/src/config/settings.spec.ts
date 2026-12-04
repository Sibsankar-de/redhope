import { describe, expect, it } from 'vitest';
import { createSettings, settings } from './settings.js';

describe('settings', () => {
  it('exposes flat settings.<ENV> accessor', () => {
    expect(settings.PORT).toBeTypeOf('number');
    expect(settings.DATABASE_URL).toContain('postgresql://');
  });

  it('constructs DATABASE_URL with defaults and percent-encoded credentials', () => {
    const result = createSettings({
      POSTGRES_USER: 'user@name',
      POSTGRES_PASSWORD: 'p@ss:word/1',
      POSTGRES_DB: 'redhope',
    });

    expect(result).toEqual({
      PORT: 3000,
      POSTGRES_HOST: 'localhost',
      POSTGRES_PORT: 5432,
      POSTGRES_USER: 'user@name',
      POSTGRES_PASSWORD: 'p@ss:word/1',
      POSTGRES_DB: 'redhope',
      POSTGRES_SCHEMA: 'public',
      DATABASE_URL:
        'postgresql://user%40name:p%40ss%3Aword%2F1@localhost:5432/redhope?schema=public',
      JWT_SECRET: 'redhope-dev-jwt-secret-change-in-production',
      JWT_EXPIRES_IN_SECONDS: 604800,
      OPENROUTER_API_KEY: '',
      OPENROUTER_TEXT_MODEL: 'openrouter/free',
      OPENROUTER_TTS_MODEL: 'fish-audio/s2.1-pro-free:free',
      AI_TIMEOUT_MS: 15000,
      TWILIO_AUTH_TOKEN: '',
      PUBLIC_BASE_URL: '',
    });
  });

  it('reads OPENROUTER_API_KEY and OPENROUTER_TEXT_MODEL overrides', () => {
    const result = createSettings({
      POSTGRES_USER: 'redhope',
      POSTGRES_PASSWORD: 'secret',
      POSTGRES_DB: 'redhope',
      OPENROUTER_API_KEY: 'sk-or-v1-test-key',
      OPENROUTER_TEXT_MODEL: 'openai/gpt-4o-mini',
    });

    expect(result.OPENROUTER_API_KEY).toBe('sk-or-v1-test-key');
    expect(result.OPENROUTER_TEXT_MODEL).toBe('openai/gpt-4o-mini');
  });

  it('throws when required postgres variables are missing', () => {
    expect(() =>
      createSettings({
        POSTGRES_PASSWORD: 'secret',
        POSTGRES_DB: 'redhope',
      }),
    ).toThrow('Missing required environment variable: POSTGRES_USER');
  });

  it('throws on invalid port numbers', () => {
    expect(() =>
      createSettings({
        PORT: '3000abc',
        POSTGRES_USER: 'redhope',
        POSTGRES_PASSWORD: 'secret',
        POSTGRES_DB: 'redhope',
      }),
    ).toThrow('Invalid port number for PORT: "3000abc"');
  });
});
