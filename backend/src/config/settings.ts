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

export function createSettings(env: NodeJS.ProcessEnv = process.env) {
  const POSTGRES_HOST = env['POSTGRES_HOST']?.trim() || 'localhost';
  const POSTGRES_PORT = parsePort(env['POSTGRES_PORT'], 5432, 'POSTGRES_PORT');
  const POSTGRES_USER = requireEnv(env, 'POSTGRES_USER');
  const POSTGRES_PASSWORD = requireEnv(env, 'POSTGRES_PASSWORD');
  const POSTGRES_DB = requireEnv(env, 'POSTGRES_DB');
  const POSTGRES_SCHEMA = env['POSTGRES_SCHEMA']?.trim() || 'public';

  const url = new URL(
    `postgresql://${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}`,
  );
  url.username = POSTGRES_USER;
  url.password = POSTGRES_PASSWORD;
  url.searchParams.set('schema', POSTGRES_SCHEMA);

  return {
    PORT: parsePort(env['PORT'], 3000, 'PORT'),
    POSTGRES_HOST,
    POSTGRES_PORT,
    POSTGRES_USER,
    POSTGRES_PASSWORD,
    POSTGRES_DB,
    POSTGRES_SCHEMA,
    DATABASE_URL: url.toString(),
  } as const;
}

export const settings = createSettings();
