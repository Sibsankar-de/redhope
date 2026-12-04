const KM_PER_DEGREE_LATITUDE = 111.32;

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface GeoRange {
  gte: number;
  lte: number;
}

export interface GeoBoundingBox {
  latitude: GeoRange;
  /** `null` when the box wraps the anti-meridian or a pole, so longitude cannot be range-filtered. */
  longitude: GeoRange | null;
}

/**
 * Returns a box that fully contains the circle of `radiusKm` around `center`.
 * It is a coarse database prefilter: callers must still apply an exact
 * Haversine distance check to the rows it returns.
 */
export function boundingBoxAround(
  center: GeoPoint,
  radiusKm: number,
): GeoBoundingBox {
  const latDelta = radiusKm / KM_PER_DEGREE_LATITUDE;
  const minLat = center.latitude - latDelta;
  const maxLat = center.latitude + latDelta;

  const latitude = {
    gte: Math.max(-90, minLat),
    lte: Math.min(90, maxLat),
  };

  if (minLat <= -90 || maxLat >= 90) {
    return { latitude, longitude: null };
  }

  const kmPerDegreeLongitude =
    KM_PER_DEGREE_LATITUDE * Math.cos((center.latitude * Math.PI) / 180);
  const lngDelta = radiusKm / kmPerDegreeLongitude;
  const minLng = center.longitude - lngDelta;
  const maxLng = center.longitude + lngDelta;

  if (minLng < -180 || maxLng > 180) {
    return { latitude, longitude: null };
  }

  return { latitude, longitude: { gte: minLng, lte: maxLng } };
}
