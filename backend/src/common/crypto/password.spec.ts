import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.js';

describe('password hashing', () => {
  it('hashes and verifies matching passwords', async () => {
    const hash = await hashPassword('StrongPass123!');
    expect(hash).toContain(':');
    await expect(verifyPassword('StrongPass123!', hash)).resolves.toBe(true);
    await expect(verifyPassword('WrongPass123!', hash)).resolves.toBe(false);
  });

  it('rejects malformed stored hashes', async () => {
    await expect(verifyPassword('StrongPass123!', 'malformed')).resolves.toBe(
      false,
    );
  });
});
