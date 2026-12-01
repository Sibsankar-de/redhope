import { Badge, type BadgeProps } from "@/components/ui/badge";
import type {
  AvailabilityStatus,
  BloodRequestStatus,
  RequestUrgency,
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
