import 'dotenv/config';

function requireEnv(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function parsePort(
  raw: string | undefined,
  fallback: number,
  key: string,
): number {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (
    !Number.isInteger(parsed) ||
    String(parsed) !== raw.trim() ||
    parsed < 1 ||
    parsed > 65535
  ) {
    throw new Error(`Invalid port number for ${key}: "${raw}"`);
  }
  return parsed;
}

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  key: string,
): number {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (
    !Number.isInteger(parsed) ||
    String(parsed) !== raw.trim() ||
    parsed < 1
  ) {
    throw new Error(`Invalid positive integer for ${key}: "${raw}"`);
  }
  return parsed;
}

export function createSettings(env: NodeJS.ProcessEnv = process.env) {
  const POSTGRES_HOST = env['POSTGRES_HOST']?.trim() || 'localhost';
  const POSTGRES_PORT = parsePort(env['POSTGRES_PORT'], 5432, 'POSTGRES_PORT');
  const POSTGRES_USER = requireEnv(env, 'POSTGRES_USER');
  const POSTGRES_PASSWORD = requireEnv(env, 'POSTGRES_PASSWORD');
  const POSTGRES_DB = requireEnv(env, 'POSTGRES_DB');
  const POSTGRES_SCHEMA = env['POSTGRES_SCHEMA']?.trim() || 'public';
  const JWT_SECRET =
    env['JWT_SECRET']?.trim() || 'redhope-dev-jwt-secret-change-in-production';
  const JWT_EXPIRES_IN_SECONDS = parsePositiveInt(
    env['JWT_EXPIRES_IN_SECONDS'],
    60 * 60 * 24 * 7,
    'JWT_EXPIRES_IN_SECONDS',
  );
  const OPENROUTER_API_KEY = env['OPENROUTER_API_KEY']?.trim() || '';
  const OPENROUTER_TEXT_MODEL =
    env['OPENROUTER_TEXT_MODEL']?.trim() || 'openrouter/free';
  const OPENROUTER_TTS_MODEL =
    env['OPENROUTER_TTS_MODEL']?.trim() || 'fish-audio/s2.1-pro-free:free';
  const TWILIO_AUTH_TOKEN = env['TWILIO_AUTH_TOKEN']?.trim() || '';
  const PUBLIC_BASE_URL = (env['PUBLIC_BASE_URL']?.trim() || '').replace(
    /\/+$/,
    '',
  );
  const AI_TIMEOUT_MS = parsePositiveInt(
    env['AI_TIMEOUT_MS'],
    15_000,
    'AI_TIMEOUT_MS',
  );

  const url = new URL(
    `postgresql://${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}`,
  );
  url.username = POSTGRES_USER;
  url.password = POSTGRES_PASSWORD;
  url.searchParams.set('schema', POSTGRES_SCHEMA);

  return {
    PORT: parsePort(env['PORT'], 4000, 'PORT'),
    POSTGRES_HOST,
    POSTGRES_PORT,
    POSTGRES_USER,
    POSTGRES_PASSWORD,
    POSTGRES_DB,
    POSTGRES_SCHEMA,
    DATABASE_URL: url.toString(),
    JWT_SECRET,
    JWT_EXPIRES_IN_SECONDS,
    OPENROUTER_API_KEY,
    OPENROUTER_TEXT_MODEL,
    OPENROUTER_TTS_MODEL,
    AI_TIMEOUT_MS,
    TWILIO_AUTH_TOKEN,
    PUBLIC_BASE_URL,
  } as const;
}

export const settings = createSettings();
