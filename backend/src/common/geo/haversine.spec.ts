import { describe, expect, it } from 'vitest';
import { calculateDistanceKm } from './haversine.js';

describe('calculateDistanceKm', () => {
  it('returns 0 for identical coordinates', () => {
    expect(calculateDistanceKm(22.5726, 88.3639, 22.5726, 88.3639)).toBe(0);
  });

  it('computes approximate distance between Kolkata and Delhi', () => {
    const km = calculateDistanceKm(22.5726, 88.3639, 28.6139, 77.209);
    expect(km).toBeGreaterThan(1250);
    expect(km).toBeLessThan(1350);
  });
});
