import { Injectable, Logger } from '@nestjs/common';
import { toStoredTrace } from '../ai/agent/agent-trace.js';
import type { AgentTool } from '../ai/agent/agent.types.js';
import { JyotiAgentRunner } from '../ai/agent/jyoti-agent.runner.js';
import { JyotiToolsets } from '../ai/tools/jyoti-toolsets.js';
import { VoiceReplyService } from '../ai/voice/voice-reply.service.js';
import { CallAudioStore } from './call-audio.store.js';
import { CallTurnCoordinator } from './call-turn.coordinator.js';
import { CallerAccountService } from './caller-account.service.js';
import { buildCallerPlannerPrompt, CALLER_REPLY_PROMPT } from './caller-prompts.js';
import {
  PhoneCallSessionRepository,
  type PhoneCallSessionState,
} from './phone-call-session.repository.js';
import type {
  TurnResultQuery,
  TwilioCallDto,
  TwilioSpeechDto,
} from './schemas/twilio.schemas.js';
import { speechLocaleFor, twilioAudioUrl, twilioUrl } from './telephony.routes.js';
import type { CallerAgentContext } from './tools/caller-agent.context.js';
import { createCallerTools } from './tools/caller.tools.js';
import {
  hangUpVerbs,
  pauseAndRedirect,
  redirectVerb,
  speakAndHangUp,
  speakAndListen,
  type SpokenOutput,
} from './twilio/twiml.js';

/** Stays under Twilio's ~15s webhook timeout, leaving room for network latency. */
const TURN_WAIT_MS = 9_000;
const HOLD_PAUSE_SECONDS = 1;

const MESSAGES = {
  greetingRegistered: (name: string) =>
    `Namaste ${name}. This is Jyoti from RedHope. How can I help you today?`,
  greetingGuest:
    'Namaste. This is Jyoti from RedHope. I can help you find blood, blood banks and donation camps, or raise an emergency blood request. How can I help you today?',
  hold: 'One moment please.',
  reprompt: "Sorry, I didn't hear anything. Please tell me how I can help.",
  goodbye: 'Thank you for calling RedHope. Goodbye.',
  failure: 'Sorry, something went wrong on our side. Please tell me again how I can help.',
  sessionLost: 'Sorry, I lost track of this call. Please call again. Goodbye.',
} as const;

@Injectable()
export class PhoneCallAgentService {
  private readonly logger = new Logger(PhoneCallAgentService.name);
  private readonly callerTools: readonly AgentTool<CallerAgentContext>[];

  constructor(
    private readonly sessions: PhoneCallSessionRepository,
    private readonly accounts: CallerAccountService,
    private readonly agent: JyotiAgentRunner,
    private readonly toolsets: JyotiToolsets,
    private readonly voice: VoiceReplyService,
    private readonly audio: CallAudioStore,
    private readonly turns: CallTurnCoordinator,
  ) {
    this.callerTools = [
      ...toolsets.account<CallerAgentContext>(),
      ...createCallerTools({ accounts, sessions }),
    ];
  }

  async answerIncomingCall(call: TwilioCallDto): Promise<string> {
    const account = await this.accounts.findByPhone(call.From);
    const session = await this.sessions.open({
      callSid: call.CallSid,
      callerPhone: call.From,
      userId: account?.id ?? null,
      city: account?.city ?? null,
      state: account?.state ?? null,
    });
    const greeting = account
      ? MESSAGES.greetingRegistered(account.name.split(' ')[0] ?? account.name)
      : MESSAGES.greetingGuest;
    return this.listen(session, { kind: 'say', text: greeting });
  }

  async handleSpeech(input: TwilioSpeechDto): Promise<string> {
    const session = await this.sessions.findActive(input.CallSid, input.From);
    if (!session) {
      return speakAndHangUp({ kind: 'say', text: MESSAGES.sessionLost }, speechLocaleFor('en'));
    }
    const speech = input.SpeechResult?.trim();
    if (!speech) {
      return this.repromptOrHangUp(session);
    }

    const turnId = this.turns.start(session.callSid, this.runTurn(session, speech));
    return this.collectTurn(session, turnId, true);
  }

  async collectTurnResult(call: TwilioCallDto, query: TurnResultQuery): Promise<string> {
    const session = await this.sessions.findActive(call.CallSid, call.From);
    if (!session) {
      return speakAndHangUp({ kind: 'say', text: MESSAGES.sessionLost }, speechLocaleFor('en'));
    }
    return this.collectTurn(session, query.turn, false);
  }

  async handleSilence(call: TwilioCallDto): Promise<string> {
    const session = await this.sessions.findActive(call.CallSid, call.From);
    if (!session) {
      return speakAndHangUp({ kind: 'say', text: MESSAGES.goodbye }, speechLocaleFor('en'));
    }
    return this.repromptOrHangUp(session);
  }

  async endCall(callSid: string): Promise<void> {
    await this.sessions.markCompleted(callSid);
  }

  private async collectTurn(
    session: PhoneCallSessionState,
    turnId: string,
    firstPoll: boolean,
  ): Promise<string> {
    const locale = speechLocaleFor(session.language);
    const poll = await this.turns.poll(turnId, session.callSid, TURN_WAIT_MS);
    switch (poll.status) {
      case 'ready':
        return poll.twiml;
      case 'pending':
        return pauseAndRedirect({
          url: twilioUrl('turnResult', { turn: turnId }),
          pauseSeconds: HOLD_PAUSE_SECONDS,
          hold: firstPoll ? { text: MESSAGES.hold, locale } : undefined,
        });
      case 'unknown':
        return this.listen(session, { kind: 'say', text: MESSAGES.failure });
    }
  }

  /** Runs one agent turn; always resolves to TwiML so a failure never drops the call. */
  private async runTurn(session: PhoneCallSessionState, speech: string): Promise<string> {
    try {
      const { history, pendingActions, facts } = await this.sessions.loadContext(session.id);
      await this.sessions.appendCallerTurn(session.id, speech);

      const account = session.userId
        ? await this.accounts.findById(session.userId)
        : null;
      const context: CallerAgentContext = {
        sessionId: session.id,
        callerPhone: session.callerPhone,
        language: session.language,
        // A linked account that was since deactivated no longer authorizes anything.
        account: { userId: account?.id ?? null },
        location: { city: session.city, state: session.state },
      };

      const run = await this.agent.run(
        {
          context,
          tools: this.callerTools,
          plannerPrompt: buildCallerPlannerPrompt({
            callerPhone: session.callerPhone,
            accountName: account?.name ?? null,
            city: session.city,
            state: session.state,
            pendingActions,
          }),
          replyPrompt: CALLER_REPLY_PROMPT,
          history,
          userMessage: speech,
          language: session.language,
          approvedActions: pendingActions,
          knownFacts: facts,
        },
        (reply) => this.voice.reply(reply),
      );

      await this.sessions.appendAgentTurn(session.id, run.output.text, {
        isError: false,
        agent: toStoredTrace(run),
      });

      const spoken: SpokenOutput =
        run.output.audioBase64 && run.output.audioMimeType
          ? {
              kind: 'audio',
              url: twilioAudioUrl(
                this.audio.put(run.output.audioBase64, run.output.audioMimeType),
              ),
            }
          : { kind: 'say', text: run.output.text };
      return this.listen(session, spoken);
    } catch (error) {
      this.logger.error(
        `Phone call turn failed for call ${session.callSid}`,
        error instanceof Error ? error.stack : String(error),
      );
      return this.listen(session, { kind: 'say', text: MESSAGES.failure });
    }
  }

  /** Speaks, then waits for the caller; silence goes to the reprompt handler. */
  private listen(session: PhoneCallSessionState, output: SpokenOutput): string {
    return speakAndListen(
      output,
      { actionUrl: twilioUrl('turn'), locale: speechLocaleFor(session.language) },
      [redirectVerb(twilioUrl('silence'))],
    );
  }

  /** One reprompt after silence; a second silence ends the call. */
  private repromptOrHangUp(session: PhoneCallSessionState): string {
    const locale = speechLocaleFor(session.language);
    return speakAndListen(
      { kind: 'say', text: MESSAGES.reprompt },
      { actionUrl: twilioUrl('turn'), locale },
      hangUpVerbs(MESSAGES.goodbye, locale),
    );
  }
}
