/** What to say to the caller: generated TTS audio when available, else Twilio's own speech. */
export type SpokenOutput =
  | { kind: 'audio'; url: string }
  | { kind: 'say'; text: string };

export interface GatherOptions {
  /** Absolute URL Twilio posts the caller's speech to. */
  actionUrl: string;
  /** BCP-47 locale for both speech recognition and `<Say>`, e.g. `en-IN`. */
  locale: string;
  timeoutSeconds?: number;
}

const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch] ?? ch);
}

function spokenVerb(output: SpokenOutput, locale: string): string {
  return output.kind === 'audio'
    ? `<Play>${escapeXml(output.url)}</Play>`
    : `<Say language="${escapeXml(locale)}">${escapeXml(output.text)}</Say>`;
}

function document(verbs: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${verbs.join('')}</Response>`;
}

/**
 * Speaks `output`, then listens for the caller's reply. If they stay silent,
 * Twilio falls through to the verbs in `onSilence`.
 */
export function speakAndListen(
  output: SpokenOutput,
  gather: GatherOptions,
  onSilence: string[],
): string {
  const gatherVerb =
    `<Gather input="speech" method="POST" speechTimeout="auto"` +
    ` timeout="${gather.timeoutSeconds ?? 6}"` +
    ` language="${escapeXml(gather.locale)}"` +
    ` action="${escapeXml(gather.actionUrl)}">` +
    spokenVerb(output, gather.locale) +
    '</Gather>';
  return document([gatherVerb, ...onSilence]);
}

export function speakAndHangUp(output: SpokenOutput, locale: string): string {
  return document([spokenVerb(output, locale), '<Hangup/>']);
}

/** Keeps the call alive while a reply is still being prepared, then polls `url`. */
export function pauseAndRedirect(options: {
  url: string;
  pauseSeconds: number;
  hold?: { text: string; locale: string };
}): string {
  return document([
    ...(options.hold
      ? [spokenVerb({ kind: 'say', text: options.hold.text }, options.hold.locale)]
      : []),
    `<Pause length="${options.pauseSeconds}"/>`,
    redirectVerb(options.url),
  ]);
}

export function redirectVerb(url: string): string {
  return `<Redirect method="POST">${escapeXml(url)}</Redirect>`;
}

export function hangUpVerbs(text: string, locale: string): string[] {
  return [spokenVerb({ kind: 'say', text }, locale), '<Hangup/>'];
}
