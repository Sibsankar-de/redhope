import { settings } from '../../config/settings.js';

export const TWILIO_ROUTE_PREFIX = 'api/v1/telephony/twilio';

export const TWILIO_ROUTES = {
  incomingCall: 'voice',
  turn: 'voice/turn',
  turnResult: 'voice/turn/result',
  silence: 'voice/silence',
  status: 'voice/status',
  audio: 'audio/:token',
} as const;

/** Absolute URL Twilio must call back, built from the configured public origin. */
export function twilioUrl(
  route: Exclude<keyof typeof TWILIO_ROUTES, 'audio'>,
  query?: Record<string, string>,
): string {
  const search = query ? `?${new URLSearchParams(query).toString()}` : '';
  return `${settings.PUBLIC_BASE_URL}/${TWILIO_ROUTE_PREFIX}/${TWILIO_ROUTES[route]}${search}`;
}

export function twilioAudioUrl(token: string): string {
  return `${settings.PUBLIC_BASE_URL}/${TWILIO_ROUTE_PREFIX}/audio/${encodeURIComponent(token)}`;
}

const SPEECH_LOCALES: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  bn: 'bn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
};

export function speechLocaleFor(language: string): string {
  return SPEECH_LOCALES[language] ?? SPEECH_LOCALES['en']!;
}
