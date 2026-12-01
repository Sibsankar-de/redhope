import { describe, expect, it } from 'vitest';
import { signJwt, verifyJwt } from './jwt.js';

describe('jwt', () => {
  const secret = 'test-secret-key';

  it('signs and verifies valid tokens', () => {
    const token = signJwt(
      { sub: 'user-1', email: 'user@example.com', role: 'USER' },
      secret,
      3600,
      1000,
    );

    const claims = verifyJwt(token, secret, 2000);
    expect(claims).toEqual({
      sub: 'user-1',
      email: 'user@example.com',
      role: 'USER',
      iat: 1000,
      exp: 4600,
    });
  });

  it('rejects expired or tampered tokens', () => {
    const token = signJwt(
      { sub: 'user-1', email: 'user@example.com', role: 'USER' },
      secret,
      60,
      1000,
    );

    expect(verifyJwt(token, secret, 1060)).toBeNull();
    expect(verifyJwt(`${token}tampered`, secret, 1010)).toBeNull();
    expect(verifyJwt(token, 'wrong-secret', 1010)).toBeNull();
  });
});
