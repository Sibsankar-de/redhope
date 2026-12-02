import { BloodGroup, RequestUrgency } from '../../../generated/prisma/client.js';

export type UserAiIntent =
  | 'BLOOD_SEARCH'
  | 'ORG_DISCOVERY'
  | 'CAMP_DISCOVERY'
  | 'CREATE_REQUEST'
  | 'FAQ'
  | 'NAVIGATION'
  | 'GUIDANCE'
  | 'GENERAL';

export type OrgAiIntent =
  | 'ORG_INVENTORY_QUERY'
  | 'ORG_SHORTAGE_INSIGHTS'
  | 'ORG_EXPIRY_INSIGHTS'
  | 'ORG_REQUEST_SUMMARY'
  | 'ORG_DONATION_SUMMARY'
  | 'ORG_CAMP_SUMMARY'
  | 'ORG_WORKFLOW_HELP'
  | 'ORG_OVERVIEW';

export interface ExtractedRequestFields {
  patientName?: string;
  bloodGroup?: BloodGroup;
  unitsRequired?: number;
  urgency?: RequestUrgency;
  hospitalName?: string;
  address?: string;
  city?: string;
  state?: string;
  contactPhone?: string;
  notes?: string;
}

const BLOOD_GROUP_PATTERNS: ReadonlyArray<
  readonly [BloodGroup, readonly RegExp[]]
> = [
  [BloodGroup.AB_POS, [/\bab\s*\+/i, /\bab\s*pos(?:itive)?\b/i, /\bab_pos\b/i]],
  [BloodGroup.AB_NEG, [/\bab\s*-/i, /\bab\s*neg(?:ative)?\b/i, /\bab_neg\b/i]],
  [BloodGroup.A_POS, [/\ba\s*\+/i, /\ba\s*pos(?:itive)?\b/i, /\ba_pos\b/i]],
  [BloodGroup.A_NEG, [/\ba\s*-/i, /\ba\s*neg(?:ative)?\b/i, /\ba_neg\b/i]],
  [BloodGroup.B_POS, [/\bb\s*\+/i, /\bb\s*pos(?:itive)?\b/i, /\bb_pos\b/i]],
  [BloodGroup.B_NEG, [/\bb\s*-/i, /\bb\s*neg(?:ative)?\b/i, /\bb_neg\b/i]],
  [BloodGroup.O_POS, [/\bo\s*\+/i, /\bo\s*pos(?:itive)?\b/i, /\bo_pos\b/i]],
  [BloodGroup.O_NEG, [/\bo\s*-/i, /\bo\s*neg(?:ative)?\b/i, /\bo_neg\b/i]],
];

export function extractBloodGroup(text: string): BloodGroup | undefined {
  for (const [group, patterns] of BLOOD_GROUP_PATTERNS) {
    if (patterns.some((pattern) => pattern.test(text))) {
      return group;
    }
  }
  return undefined;
}

export function extractUnits(text: string): number | undefined {
  const match = text.match(/\b(\d{1,2})\s*(?:units?|bags?|pints?)\b/i);
  if (!match?.[1]) {
    return undefined;
  }
  const value = Number.parseInt(match[1], 10);
  if (Number.isInteger(value) && value >= 1 && value <= 50) {
    return value;
  }
  return undefined;
}

export function extractUrgency(text: string): RequestUrgency | undefined {
  const lower = text.toLowerCase();
  if (
    /\b(critical|emergency|immediately|asap|icu|trauma|accident|life[- ]?threatening)\b/.test(
      lower,
    )
  ) {
    return RequestUrgency.CRITICAL;
  }
  if (/\b(urgent|high|today|soon|priority)\b/.test(lower)) {
    return RequestUrgency.HIGH;
  }
  if (/\b(normal|scheduled|planned|routine|elective)\b/.test(lower)) {
    return RequestUrgency.NORMAL;
  }
  return undefined;
}

export function extractPhone(text: string): string | undefined {
  const match = text.match(/(?:\+?\d[\d\s-]{7,16}\d)/);
  return match ? match[0].replace(/\s+/g, '') : undefined;
}

export function extractCity(text: string): string | undefined {
  const matches = text.matchAll(
    /\b(?:in|at|near|around|from)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/g,
  );
  const stopWords = new Set([
    'Hospital',
    'Blood',
    'Bank',
    'Emergency',
    'RedHope',
    'Need',
  ]);
  const facilitySuffix =
    /\b(Hospital|Medical College|Clinic|Nursing Home|Blood Bank|Institute)\b/i;

  for (const match of matches) {
    const candidate = match[1]?.trim();
    if (
      candidate &&
      !stopWords.has(candidate) &&
      !facilitySuffix.test(candidate)
    ) {
      return candidate;
    }
  }
  return undefined;
}

export function extractHospitalName(text: string): string | undefined {
  const match = text.match(
    /\b([A-Z][A-Za-z0-9\s&.-]{2,40}?\s+(?:Hospital|Medical College|Clinic|Nursing Home|Blood Bank|Institute))\b/,
  );
  return match?.[1]?.trim();
}

export function extractPatientName(text: string): string | undefined {
  const match = text.match(
    /\b(?:patient(?:\s+name)?(?:\s+is)?|for)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/,
  );
  if (match?.[1]) {
    const candidate = match[1].trim();
    if (
      !/^(Blood|Emergency|Hospital|Urgent|Donation|My|The)$/i.test(candidate)
    ) {
      return candidate;
    }
  }
  return undefined;
}

export function extractRequestFields(text: string): ExtractedRequestFields {
  const bloodGroup = extractBloodGroup(text);
  const unitsRequired = extractUnits(text);
  const urgency = extractUrgency(text);
  const contactPhone = extractPhone(text);
  const hospitalName = extractHospitalName(text);
  const city = extractCity(text);
  const patientName = extractPatientName(text);

  return {
    ...(patientName ? { patientName } : {}),
    ...(bloodGroup ? { bloodGroup } : {}),
    ...(unitsRequired ? { unitsRequired } : {}),
    ...(urgency ? { urgency } : {}),
    ...(hospitalName ? { hospitalName } : {}),
    ...(city ? { city } : {}),
    ...(contactPhone ? { contactPhone } : {}),
  };
}

export function classifyUserIntent(text: string): UserAiIntent {
  const lower = text.toLowerCase();

  if (
    /\b(create|submit|raise|post|make)\b.*\b(request|emergency)\b/.test(lower) ||
    /\bpatient\b.*\b(need|require|blood)\b/.test(lower)
  ) {
    return 'CREATE_REQUEST';
  }
  if (/\b(camp|camps|donation drive|drive)\b/.test(lower)) {
    return 'CAMP_DISCOVERY';
  }
  if (
    /\b(blood bank|organization|hospital|clinic|ngo)\b/.test(lower) &&
    /\b(find|near|nearby|discover|list|search|verified|where)\b/.test(lower)
  ) {
    return 'ORG_DISCOVERY';
  }
  if (
    extractBloodGroup(text) !== undefined ||
    /\b(find|search|available|availability|need|looking for)\b.*\b(blood|units?)\b/.test(
      lower,
    )
  ) {
    return 'BLOOD_SEARCH';
  }
  if (
    /\b(how do i|where is|navigate|open|go to|screen|tab|page)\b/.test(lower)
  ) {
    return 'NAVIGATION';
  }
  if (
    /\b(eligible|eligibility|how often|prepare|eat|fasting|cooldown|90 days|compatible|compatibility|who can donate)\b/.test(
      lower,
    )
  ) {
    return 'FAQ';
  }
  if (
    /\b(my status|guidance|help me|what should i do|next step|summary)\b/.test(
      lower,
    )
  ) {
    return 'GUIDANCE';
  }
  return 'GENERAL';
}

export function classifyOrgIntent(text: string): OrgAiIntent {
  const lower = text.toLowerCase();

  if (/\b(expir|shelf[- ]?life|aging|stale|old stock)\b/.test(lower)) {
    return 'ORG_EXPIRY_INSIGHTS';
  }
  if (/\b(shortage|low|critical|out of stock|deficit|running out)\b/.test(lower)) {
    return 'ORG_SHORTAGE_INSIGHTS';
  }
  if (/\b(inventory|stock|units|available|blood group)\b/.test(lower)) {
    return 'ORG_INVENTORY_QUERY';
  }
  if (/\b(request|fulfil|fulfill|open|urgent|emergency)\b/.test(lower)) {
    return 'ORG_REQUEST_SUMMARY';
  }
  if (/\b(camp|camps|registration|check[- ]?in|event)\b/.test(lower)) {
    return 'ORG_CAMP_SUMMARY';
  }
  if (/\b(donation|donations|donor|collected|donated)\b/.test(lower)) {
    return 'ORG_DONATION_SUMMARY';
  }
  if (/\b(how|workflow|verify|verification|staff|permission|guide)\b/.test(lower)) {
    return 'ORG_WORKFLOW_HELP';
  }
  return 'ORG_OVERVIEW';
}

export function formatBloodGroupLabel(group: BloodGroup): string {
  return group.replace('_POS', '+').replace('_NEG', '-');
}
