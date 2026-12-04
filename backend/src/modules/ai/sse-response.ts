import type { Response } from 'express';

export type SseEmitter = (event: string, data: unknown) => void;

/** Switches an Express response to server-sent events and returns an emitter. */
export function openSseStream(res: Response): SseEmitter {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  return (event, data) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
}

/** Runs `work`, reporting an unexpected failure as an `error` event, and always ends the stream. */
export async function runSseStream(
  res: Response,
  emit: SseEmitter,
  work: () => Promise<void>,
): Promise<void> {
  try {
    await work();
  } catch (error) {
    emit('error', {
      message: error instanceof Error ? error.message : 'Unable to stream response.',
    });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}
