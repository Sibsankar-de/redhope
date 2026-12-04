import type { GeoPoint } from '../../common/geo/bounding-box.js';
import type {
  AvailabilityStatus,
  BloodGroup,
  CampStatus,
  OrganizationType,
} from '../../generated/prisma/client.js';

/** Where a nearby search is centred: exact coordinates take precedence over a city name. */
export type NearbyOrigin =
  | { kind: 'point'; point: GeoPoint }
  | { kind: 'city'; city: string };

export interface NearbySearchWindow {
  radiusKm: number;
  limit: number;
}

export interface BloodBankFilters extends NearbySearchWindow {
  bloodGroup?: BloodGroup;
  minUnits: number;
  type?: OrganizationType;
}

export interface CampFilters extends NearbySearchWindow {
  withinDays?: number;
}

export interface CampaignFilters extends NearbySearchWindow {
  bloodGroup?: BloodGroup;
}

export interface NearbyBloodBank {
  id: string;
  name: string;
  type: OrganizationType;
  phone: string;
  address: string;
  city: string;
  state: string;
  operatingHours: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  availability: Array<{
    bloodGroup: BloodGroup;
    unitsAvailable: number;
    status: AvailabilityStatus;
    updatedAt: Date;
  }>;
}

export interface NearbyCamp {
  id: string;
  title: string;
  venueName: string;
  address: string;
  city: string;
  state: string;
  startTime: Date;
  endTime: Date;
  status: CampStatus;
  capacity: number | null;
  spotsRemaining: number | null;
  contactPhone: string | null;
  organization: { id: string; name: string };
  distanceKm: number | null;
}

export interface NearbyCampaign {
  id: string;
  title: string;
  description: string;
  initiativeType: string;
  targetBloodGroup: BloodGroup | null;
  goalUnits: number | null;
  collectedUnits: number;
  city: string | null;
  state: string | null;
  startDate: Date;
  endDate: Date;
  isRuralOutreach: boolean;
  participantsCount: number;
  organization: { id: string; name: string; city: string };
  distanceKm: number | null;
}

export interface NearbyResult<T> {
  origin: NearbyOrigin;
  radiusKm: number;
  items: T[];
}
