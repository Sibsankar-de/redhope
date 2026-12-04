import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/settings.js', () => ({
  settings: { PUBLIC_BASE_URL: 'https://api.redhope.test' },
}));

import type { AgentFinalizer, AgentRunInput, AgentTrace } from '../ai/agent/agent.types.js';
import type { JyotiAgentRunner } from '../ai/agent/jyoti-agent.runner.js';
import type { JyotiToolsets } from '../ai/tools/jyoti-toolsets.js';
import type { VoiceReplyService } from '../ai/voice/voice-reply.service.js';
import { CallAudioStore } from './call-audio.store.js';
import { CallTurnCoordinator } from './call-turn.coordinator.js';
import type { CallerAccountService } from './caller-account.service.js';
import { PhoneCallAgentService } from './phone-call-agent.service.js';
import type { PhoneCallSessionRepository } from './phone-call-session.repository.js';

const session = {
  id: 'sess-1',
  callSid: 'CA1',
  callerPhone: '+919876543210',
  userId: null,
  language: 'en',
  city: null,
  state: null,
};

const trace: AgentTrace = { stopReason: 'ready', steps: [], pendingActions: [], facts: [] };

function setup(options: { audio: boolean; failRun?: boolean }) {
  const sessions = {
    open: vi.fn().mockResolvedValue(session),
    findActive: vi.fn().mockResolvedValue(session),
    loadContext: vi.fn().mockResolvedValue({ history: [], pendingActions: [] }),
    appendCallerTurn: vi.fn(),
    appendAgentTurn: vi.fn(),
  };
  const accounts = { findByPhone: vi.fn().mockResolvedValue(null), findById: vi.fn() };
  const voice = {
    reply: vi.fn().mockResolvedValue({
      text: 'There are 2 blood banks near Howrah.',
      audioBase64: options.audio ? Buffer.from('mp3').toString('base64') : null,
      audioMimeType: options.audio ? 'audio/mpeg' : null,
    }),
  };
  const run = vi.fn(async (input: AgentRunInput<unknown>, finalize: AgentFinalizer<unknown>) => {
    if (options.failRun) throw new Error('boom');
    return {
      ...trace,
      output: await finalize({ systemPrompt: 's', messages: [], language: input.language, fallbackText: 'fb' }, trace),
    };
  });
  const audio = new CallAudioStore();
  const service = new PhoneCallAgentService(
    sessions as unknown as PhoneCallSessionRepository,
    accounts as unknown as CallerAccountService,
    { run } as unknown as JyotiAgentRunner,
    { account: () => [] } as unknown as JyotiToolsets,
    voice as unknown as VoiceReplyService,
    audio,
    new CallTurnCoordinator(),
  );
  return { service, sessions, accounts, voice, run, audio };
}

describe('PhoneCallAgentService', () => {
  it('greets a registered caller by name and listens for speech', async () => {
    const { service, accounts, sessions } = setup({ audio: true });
    accounts.findByPhone.mockResolvedValue({ id: 'u1', name: 'Ravi Kumar', city: 'Kolkata', state: 'WB' });

    const twiml = await service.answerIncomingCall({ CallSid: 'CA1', From: '+919876543210' });

    expect(sessions.open).toHaveBeenCalledWith({
      callSid: 'CA1',
      callerPhone: '+919876543210',
      userId: 'u1',
      city: 'Kolkata',
      state: 'WB',
    });
    expect(twiml).toContain('Namaste Ravi.');
    expect(twiml).toContain('action="https://api.redhope.test/api/v1/telephony/twilio/voice/turn"');
    expect(twiml).toContain('<Redirect method="POST">https://api.redhope.test/api/v1/telephony/twilio/voice/silence</Redirect>');
  });

  it('runs the voice agent as an unregistered caller and plays the generated reply audio', async () => {
    const { service, run, sessions, audio } = setup({ audio: true });

    const twiml = await service.handleSpeech({ CallSid: 'CA1', From: '+919876543210', SpeechResult: 'Blood banks in Howrah' });

    const input = run.mock.calls[0]![0];
    expect(input.context).toMatchObject({ account: { userId: null }, callerPhone: '+919876543210', sessionId: 'sess-1' });
    expect(input.plannerPrompt).toContain('no RedHope account yet');
    expect(sessions.appendCallerTurn).toHaveBeenCalledWith('sess-1', 'Blood banks in Howrah');
    expect(sessions.appendAgentTurn).toHaveBeenCalledWith(
      'sess-1',
      'There are 2 blood banks near Howrah.',
      expect.objectContaining({ isError: false }),
    );
    const token = /audio\/([0-9a-f]+)<\/Play>/.exec(twiml)![1]!;
    expect(audio.get(token)?.mimeType).toBe('audio/mpeg');
  });

  it('falls back to spoken text when TTS is unavailable', async () => {
    const { service } = setup({ audio: false });
    const twiml = await service.handleSpeech({ CallSid: 'CA1', From: '+919876543210', SpeechResult: 'Hi' });
    expect(twiml).toContain('<Say language="en-IN">There are 2 blood banks near Howrah.</Say>');
  });

  it('keeps the call alive with an apology when a turn fails', async () => {
    const { service } = setup({ audio: true, failRun: true });
    const twiml = await service.handleSpeech({ CallSid: 'CA1', From: '+919876543210', SpeechResult: 'Hi' });
    expect(twiml).toContain('something went wrong');
    expect(twiml).toContain('<Gather');
  });

  it('reprompts on silence without running the agent, then hangs up on a second silence', async () => {
    const { service, run } = setup({ audio: true });
    const twiml = await service.handleSpeech({ CallSid: 'CA1', From: '+919876543210', SpeechResult: '' });
    expect(run).not.toHaveBeenCalled();
    expect(twiml).toContain("didn&apos;t hear anything");
    expect(twiml).toMatch(/Goodbye\.<\/Say><Hangup\/><\/Response>$/);
  });

  it('ends the call when the session does not belong to the caller', async () => {
    const { service, sessions, run } = setup({ audio: true });
    sessions.findActive.mockResolvedValue(null);
    const twiml = await service.handleSpeech({ CallSid: 'CA1', From: '+910000000000', SpeechResult: 'Hi' });
    expect(run).not.toHaveBeenCalled();
    expect(twiml).toContain('<Hangup/>');
  });
});
