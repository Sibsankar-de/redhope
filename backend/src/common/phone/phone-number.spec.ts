import { describe, expect, it } from 'vitest';
import { normalizePhone, phoneLookupCandidates } from './phone-number.js';

describe('phone-number', () => {
  it('normalizes formatting while keeping a leading plus', () => {
    expect(normalizePhone(' +91 98765-43210 ')).toBe('+919876543210');
    expect(normalizePhone('(98765) 43210')).toBe('9876543210');
  });

  it('produces every stored spelling of an E.164 number', () => {
    expect(phoneLookupCandidates('+919876543210')).toEqual([
      '+919876543210',
      '919876543210',
      '9876543210',
      '09876543210',
      '+91 9876543210',
    ]);
  });

  it('does not expand short or empty numbers', () => {
    expect(phoneLookupCandidates('12345')).toEqual(['12345']);
    expect(phoneLookupCandidates('anonymous')).toEqual([]);
  });
});
