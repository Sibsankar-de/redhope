import { describe, expect, it } from 'vitest';
import { hangUpVerbs, pauseAndRedirect, speakAndListen } from './twiml.js';

describe('twiml', () => {
  it('escapes spoken text and gathers speech at the action URL', () => {
    const xml = speakAndListen(
      { kind: 'say', text: 'O+ & B- <available>' },
      { actionUrl: 'https://x.test/turn?a=1&b=2', locale: 'en-IN' },
      hangUpVerbs('Goodbye', 'en-IN'),
    );
    expect(xml).toContain('<Say language="en-IN">O+ &amp; B- &lt;available&gt;</Say>');
    expect(xml).toContain('action="https://x.test/turn?a=1&amp;b=2"');
    expect(xml).toMatch(/<\/Gather><Say language="en-IN">Goodbye<\/Say><Hangup\/><\/Response>$/);
  });

  it('plays generated audio inside the gather', () => {
    const xml = speakAndListen(
      { kind: 'audio', url: 'https://x.test/audio/abc' },
      { actionUrl: 'https://x.test/turn', locale: 'hi-IN' },
      [],
    );
    expect(xml).toContain('<Play>https://x.test/audio/abc</Play>');
  });

  it('pauses and redirects while a reply is pending', () => {
    expect(pauseAndRedirect({ url: 'https://x.test/r', pauseSeconds: 2 })).toBe(
      '<?xml version="1.0" encoding="UTF-8"?><Response><Pause length="2"/><Redirect method="POST">https://x.test/r</Redirect></Response>',
    );
  });
});
