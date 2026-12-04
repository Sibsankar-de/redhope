import { describe, expect, it } from 'vitest';
import {
  computeTwilioSignature,
  isValidTwilioSignature,
} from './twilio-signature.js';

describe('twilio-signature', () => {
  // Reference vector from Twilio's security documentation.
  const authToken = '12345';
  const url = 'https://mycompany.com/myapp.php?foo=1&bar=2';
  const params = {
    CallSid: 'CA1234567890ABCDE',
    Caller: '+12349013030',
    Digits: '1234',
    From: '+12349013030',
    To: '+18005551212',
  };

  it('matches the documented reference signature', () => {
    expect(computeTwilioSignature(authToken, url, params)).toBe(
      '0/KCTR6DLpKmkAf8muzZqo1nDgQ=',
    );
  });

  it('rejects tampered parameters and wrong signatures', () => {
    const signature = computeTwilioSignature(authToken, url, params);
    expect(isValidTwilioSignature(authToken, signature, url, params)).toBe(true);
    expect(
      isValidTwilioSignature(authToken, signature, url, { ...params, From: '+10000000000' }),
    ).toBe(false);
    expect(isValidTwilioSignature(authToken, 'short', url, params)).toBe(false);
  });
});
