const NATIONAL_NUMBER_LENGTH = 10;

/** Strips formatting, keeping a single leading `+` if present. */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  return trimmed.startsWith('+') ? `+${digits}` : digits;
}

/**
 * The stored spellings one number may have (E.164, without `+`, national,
 * national with trunk `0`). Phones are stored as users typed them, so lookups
 * match against all of these.
 */
export function phoneLookupCandidates(raw: string): string[] {
  const normalized = normalizePhone(raw);
  const digits = normalized.replace(/^\+/, '');
  if (digits.length < NATIONAL_NUMBER_LENGTH) {
    return digits.length > 0 ? [normalized] : [];
  }
  const national = digits.slice(-NATIONAL_NUMBER_LENGTH);
  const countryCode = digits.slice(0, -NATIONAL_NUMBER_LENGTH);
  return [
    ...new Set([
      normalized,
      digits,
      national,
      `0${national}`,
      ...(countryCode ? [`+${countryCode}${national}`, `+${countryCode} ${national}`] : []),
    ]),
  ];
}
