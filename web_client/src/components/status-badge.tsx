import { Badge, type BadgeProps } from "@/components/ui/badge";
import type {
  AvailabilityStatus,
  BloodRequestStatus,
  CampRegistrationStatus,
  CampStatus,
  CampaignStatus,
  DonorCoordinationStatus,
  RequestUrgency,
  StaffRole,
  VerificationStatus,
} from "@/domain/types";

const VERIFICATION_MAP: Record<
  VerificationStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  VERIFIED: { label: "VERIFIED", variant: "ok" },
  PENDING: { label: "PENDING", variant: "warn" },
  REJECTED: { label: "REJECTED", variant: "critical" },
  SUSPENDED: { label: "SUSPENDED", variant: "critical" },
};

const AVAILABILITY_MAP: Record<
  AvailabilityStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  AVAILABLE: { label: "AVAILABLE", variant: "ok" },
  LOW: { label: "LOW STOCK", variant: "warn" },
  CRITICAL: { label: "CRITICAL", variant: "critical" },
  OUT_OF_STOCK: { label: "OUT OF STOCK", variant: "critical" },
};

const URGENCY_MAP: Record<
  RequestUrgency,
  { label: string; variant: BadgeProps["variant"] }
> = {
  CRITICAL: { label: "CRITICAL", variant: "critical" },
  HIGH: { label: "HIGH", variant: "warn" },
  NORMAL: { label: "NORMAL", variant: "default" },
};

const REQUEST_STATUS_MAP: Record<
  BloodRequestStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  OPEN: { label: "OPEN", variant: "info" },
  ACCEPTED: { label: "ACCEPTED", variant: "warn" },
  PARTIALLY_FULFILLED: { label: "PARTIAL", variant: "warn" },
  FULFILLED: { label: "FULFILLED", variant: "ok" },
  CANCELLED: { label: "CANCELLED", variant: "critical" },
};

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const cfg = VERIFICATION_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  const cfg = AVAILABILITY_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function UrgencyBadge({ urgency }: { urgency: RequestUrgency }) {
  const cfg = URGENCY_MAP[urgency];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function RequestStatusBadge({
  status,
}: {
  status: BloodRequestStatus;
}) {
  const cfg = REQUEST_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function DonorAvailabilityBadge({
  isAvailable,
}: {
  isAvailable: boolean;
}) {
  return (
    <Badge variant={isAvailable ? "ok" : "warn"}>
      {isAvailable ? "AVAILABLE" : "UNAVAILABLE"}
    </Badge>
  );
}

const CAMP_STATUS_MAP: Record<
  CampStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  DRAFT: { label: "DRAFT", variant: "default" },
  UPCOMING: { label: "UPCOMING", variant: "info" },
  ONGOING: { label: "ONGOING", variant: "warn" },
  COMPLETED: { label: "COMPLETED", variant: "ok" },
  CANCELLED: { label: "CANCELLED", variant: "critical" },
};

const CAMP_REG_STATUS_MAP: Record<
  CampRegistrationStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  REGISTERED: { label: "REGISTERED", variant: "info" },
  CHECKED_IN: { label: "CHECKED IN", variant: "warn" },
  DONATED: { label: "DONATED", variant: "ok" },
  CANCELLED: { label: "CANCELLED", variant: "critical" },
  NO_SHOW: { label: "NO SHOW", variant: "default" },
};

const CAMPAIGN_STATUS_MAP: Record<
  CampaignStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  PLANNED: { label: "PLANNED", variant: "info" },
  ACTIVE: { label: "ACTIVE", variant: "ok" },
  PAUSED: { label: "PAUSED", variant: "warn" },
  COMPLETED: { label: "COMPLETED", variant: "default" },
};

const COORDINATION_STATUS_MAP: Record<
  DonorCoordinationStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  INVITED: { label: "INVITED", variant: "info" },
  CONFIRMED: { label: "CONFIRMED", variant: "warn" },
  COMPLETED: { label: "COMPLETED", variant: "ok" },
  DECLINED: { label: "DECLINED", variant: "critical" },
};

const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  ORG_ADMIN: "ORG ADMIN",
  COORDINATOR: "COORDINATOR",
  INVENTORY_MANAGER: "INVENTORY MGR",
  CAMP_MANAGER: "CAMP MGR",
  STAFF_VIEWER: "VIEWER",
};

export function CampStatusBadge({ status }: { status: CampStatus }) {
  const cfg = CAMP_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function CampRegistrationStatusBadge({
  status,
}: {
  status: CampRegistrationStatus;
}) {
  const cfg = CAMP_REG_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const cfg = CAMPAIGN_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function DonorCoordinationBadge({
  status,
}: {
  status: DonorCoordinationStatus;
}) {
  const cfg = COORDINATION_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function StaffRoleBadge({ role }: { role: StaffRole }) {
  return <Badge variant="outline">{STAFF_ROLE_LABELS[role]}</Badge>;
}
