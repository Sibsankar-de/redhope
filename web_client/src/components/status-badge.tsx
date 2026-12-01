import { Badge, type BadgeProps } from "@/components/ui/badge";
import type {
  AvailabilityStatus,
  BloodRequestStatus,
  DonorStatus,
  RequestUrgency,
  VerificationStatus,
} from "@/domain/types";

const VERIFICATION_MAP: Record<
  VerificationStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  approved: { label: "VERIFIED", variant: "ok" },
  under_review: { label: "UNDER REVIEW", variant: "info" },
  pending: { label: "PENDING", variant: "warn" },
  rejected: { label: "REJECTED", variant: "critical" },
};

const AVAILABILITY_MAP: Record<
  AvailabilityStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  available: { label: "AVAILABLE", variant: "ok" },
  low: { label: "LOW STOCK", variant: "warn" },
  critical: { label: "CRITICAL", variant: "critical" },
  unavailable: { label: "OUT OF STOCK", variant: "critical" },
};

const URGENCY_MAP: Record<
  RequestUrgency,
  { label: string; variant: BadgeProps["variant"] }
> = {
  critical: { label: "CRITICAL", variant: "critical" },
  urgent: { label: "URGENT", variant: "warn" },
  standard: { label: "STANDARD", variant: "default" },
};

const REQUEST_STATUS_MAP: Record<
  BloodRequestStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  open: { label: "OPEN", variant: "info" },
  responded: { label: "RESPONDED", variant: "warn" },
  fulfilled: { label: "FULFILLED", variant: "ok" },
  declined: { label: "DECLINED", variant: "critical" },
};

const DONOR_STATUS_MAP: Record<
  DonorStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  active: { label: "ELIGIBLE", variant: "ok" },
  deferred: { label: "DEFERRED", variant: "warn" },
  inactive: { label: "INACTIVE", variant: "default" },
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

export function DonorStatusBadge({ status }: { status: DonorStatus }) {
  const cfg = DONOR_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
