import { ForbiddenException, ServiceUnavailableException, type ExecutionContext } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const settingsMock = vi.hoisted(() => ({ TWILIO_AUTH_TOKEN: '', PUBLIC_BASE_URL: '' }));
vi.mock('../../../config/settings.js', () => ({ settings: settingsMock }));

import { computeTwilioSignature } from './twilio-signature.js';
import { TwilioWebhookGuard } from './twilio-webhook.guard.js';

const body = { CallSid: 'CA1', From: '+919876543210', SpeechResult: 'need blood' };
const path = '/api/v1/telephony/twilio/voice/turn';

function contextWith(signature: string | undefined, requestBody: object = body): ExecutionContext {
  const request = {
    originalUrl: path,
    body: requestBody,
    header: (name: string) => (name === 'x-twilio-signature' ? signature : undefined),
  };
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

describe('TwilioWebhookGuard', () => {
  const guard = new TwilioWebhookGuard();

  beforeEach(() => {
    settingsMock.TWILIO_AUTH_TOKEN = 'secret-token';
    settingsMock.PUBLIC_BASE_URL = 'https://api.redhope.test';
  });

  it('accepts requests signed for the public URL', () => {
    const signature = computeTwilioSignature('secret-token', `https://api.redhope.test${path}`, body);
    expect(guard.canActivate(contextWith(signature))).toBe(true);
  });

  it('rejects missing or forged signatures', () => {
    expect(() => guard.canActivate(contextWith(undefined))).toThrow(ForbiddenException);
    const signature = computeTwilioSignature('secret-token', `https://api.redhope.test${path}`, body);
    expect(() => guard.canActivate(contextWith(signature, { ...body, From: '+911111111111' }))).toThrow(
      ForbiddenException,
    );
  });

  it('refuses all requests when telephony is not configured', () => {
    settingsMock.TWILIO_AUTH_TOKEN = '';
    expect(() => guard.canActivate(contextWith('x'))).toThrow(ServiceUnavailableException);
  });
});
