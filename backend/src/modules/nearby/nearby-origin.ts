import { BadRequestException } from '@nestjs/common';
import type { NearbyOrigin } from './nearby.types.js';

export interface NearbyLocationInput {
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
}

/**
 * Resolves the search centre from the first input that carries a usable
 * location. Earlier inputs take precedence, so callers list the most explicit
 * source (e.g. what the user just asked for) first.
 */
export function resolveNearbyOrigin(
  ...candidates: ReadonlyArray<NearbyLocationInput | undefined>
): NearbyOrigin {
  for (const candidate of candidates) {
    if (!candidate) continue;
    const { latitude, longitude, city } = candidate;
    if (
      latitude !== undefined &&
      latitude !== null &&
      longitude !== undefined &&
      longitude !== null
    ) {
      return { kind: 'point', point: { latitude, longitude } };
    }
    const trimmedCity = city?.trim();
    if (trimmedCity) {
      return { kind: 'city', city: trimmedCity };
    }
  }

  throw new BadRequestException(
    'A location is required: provide coordinates or a city name.',
  );
}
