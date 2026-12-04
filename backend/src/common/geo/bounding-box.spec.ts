import { describe, expect, it } from 'vitest';
import { boundingBoxAround } from './bounding-box.js';
import { calculateDistanceKm } from './haversine.js';

describe('boundingBoxAround', () => {
  it('contains every point on the radius circle', () => {
    const center = { latitude: 22.5726, longitude: 88.3639 };
    const box = boundingBoxAround(center, 25);

    const north = { latitude: center.latitude + 25 / 111.32, longitude: center.longitude };
    expect(calculateDistanceKm(center.latitude, center.longitude, north.latitude, north.longitude)).toBeCloseTo(25, 0);
    expect(north.latitude).toBeLessThanOrEqual(box.latitude.lte);
    expect(box.longitude).not.toBeNull();
    expect(box.longitude!.gte).toBeLessThan(center.longitude);
    expect(box.longitude!.lte).toBeGreaterThan(center.longitude);
    expect(box.longitude!.lte - center.longitude).toBeGreaterThan(25 / 111.32);
  });

  it('drops the longitude range when the box crosses the anti-meridian', () => {
    const box = boundingBoxAround({ latitude: 0, longitude: 179.9 }, 50);
    expect(box.longitude).toBeNull();
  });

  it('clamps latitude and drops longitude near a pole', () => {
    const box = boundingBoxAround({ latitude: 89.9, longitude: 10 }, 50);
    expect(box.latitude.lte).toBe(90);
    expect(box.longitude).toBeNull();
  });
});
