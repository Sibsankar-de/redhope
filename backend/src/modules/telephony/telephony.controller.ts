import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../../common/auth/auth.decorators.js';
import { CallAudioStore } from './call-audio.store.js';
import { PhoneCallAgentService } from './phone-call-agent.service.js';
import {
  audioTokenSchema,
  turnResultQuerySchema,
  twilioCallSchema,
  twilioSpeechSchema,
  twilioStatusSchema,
  type TurnResultQuery,
  type TwilioCallDto,
  type TwilioSpeechDto,
  type TwilioStatusDto,
} from './schemas/twilio.schemas.js';
import { TWILIO_ROUTE_PREFIX, TWILIO_ROUTES } from './telephony.routes.js';
import { TwilioWebhookGuard } from './twilio/twilio-webhook.guard.js';

const TWIML_CONTENT_TYPE = 'text/xml; charset=utf-8';
const ENDED_CALL_STATUSES = new Set(['completed', 'busy', 'failed', 'no-answer', 'canceled']);

/** Twilio voice webhooks. Authenticated by Twilio's request signature, not by JWT. */
@Public()
@Controller(TWILIO_ROUTE_PREFIX)
export class TelephonyController {
  constructor(
    private readonly calls: PhoneCallAgentService,
    private readonly audio: CallAudioStore,
  ) {}

  @UseGuards(TwilioWebhookGuard)
  @Post(TWILIO_ROUTES.incomingCall)
  @HttpCode(200)
  @Header('Content-Type', TWIML_CONTENT_TYPE)
  incomingCall(@Body({ schema: twilioCallSchema }) body: TwilioCallDto) {
    return this.calls.answerIncomingCall(body);
  }

  @UseGuards(TwilioWebhookGuard)
  @Post(TWILIO_ROUTES.turn)
  @HttpCode(200)
  @Header('Content-Type', TWIML_CONTENT_TYPE)
  turn(@Body({ schema: twilioSpeechSchema }) body: TwilioSpeechDto) {
    return this.calls.handleSpeech(body);
  }

  @UseGuards(TwilioWebhookGuard)
  @Post(TWILIO_ROUTES.turnResult)
  @HttpCode(200)
  @Header('Content-Type', TWIML_CONTENT_TYPE)
  turnResult(
    @Body({ schema: twilioCallSchema }) body: TwilioCallDto,
    @Query({ schema: turnResultQuerySchema }) query: TurnResultQuery,
  ) {
    return this.calls.collectTurnResult(body, query);
  }

  @UseGuards(TwilioWebhookGuard)
  @Post(TWILIO_ROUTES.silence)
  @HttpCode(200)
  @Header('Content-Type', TWIML_CONTENT_TYPE)
  silence(@Body({ schema: twilioCallSchema }) body: TwilioCallDto) {
    return this.calls.handleSilence(body);
  }

  @UseGuards(TwilioWebhookGuard)
  @Post(TWILIO_ROUTES.status)
  @HttpCode(204)
  async status(@Body({ schema: twilioStatusSchema }) body: TwilioStatusDto) {
    if (ENDED_CALL_STATUSES.has(body.CallStatus)) {
      await this.calls.endCall(body.CallSid);
    }
  }

  /** Fetched by Twilio's `<Play>`; the 256-bit token is the capability. */
  @Get(TWILIO_ROUTES.audio)
  playAudio(
    @Param('token', { schema: audioTokenSchema }) token: string,
    @Res() res: Response,
  ) {
    const audio = this.audio.get(token);
    if (!audio) {
      throw new NotFoundException('Audio not found or expired');
    }
    res.setHeader('Content-Type', audio.mimeType);
    res.setHeader('Cache-Control', 'no-store');
    res.send(audio.data);
  }
}
