import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Request } from 'express';
import { settings } from '../../../config/settings.js';
import { isValidTwilioSignature, type TwilioParams } from './twilio-signature.js';

function stringParams(body: unknown): TwilioParams {
  if (!body || typeof body !== 'object') {
    return {};
  }
  return Object.fromEntries(
    Object.entries(body).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}

/** Admits only requests signed by Twilio with this account's auth token. */
@Injectable()
export class TwilioWebhookGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!settings.TWILIO_AUTH_TOKEN || !settings.PUBLIC_BASE_URL) {
      throw new ServiceUnavailableException('Voice calling is not configured');
    }

    const request = context.switchToHttp().getRequest<Request>();
    const signature = request.header('x-twilio-signature');
    const url = `${settings.PUBLIC_BASE_URL}${request.originalUrl}`;
    if (
      !signature ||
      !isValidTwilioSignature(
        settings.TWILIO_AUTH_TOKEN,
        signature,
        url,
        stringParams(request.body),
      )
    ) {
      throw new ForbiddenException('Invalid Twilio signature');
    }
    return true;
  }
}
