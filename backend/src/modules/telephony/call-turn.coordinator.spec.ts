import { describe, expect, it } from 'vitest';
import { CallTurnCoordinator } from './call-turn.coordinator.js';

describe('CallTurnCoordinator', () => {
  it('reports pending until the turn finishes, then hands it back once', async () => {
    const coordinator = new CallTurnCoordinator();
    let finish!: (twiml: string) => void;
    const turnId = coordinator.start('CA1', new Promise((resolve) => (finish = resolve)));

    await expect(coordinator.poll(turnId, 'CA1', 5)).resolves.toEqual({ status: 'pending' });
    finish('<Response/>');
    await expect(coordinator.poll(turnId, 'CA1', 50)).resolves.toEqual({ status: 'ready', twiml: '<Response/>' });
    await expect(coordinator.poll(turnId, 'CA1', 5)).resolves.toEqual({ status: 'unknown' });
  });

  it('never hands a turn to a different call', async () => {
    const coordinator = new CallTurnCoordinator();
    const turnId = coordinator.start('CA1', Promise.resolve('<Response/>'));
    await expect(coordinator.poll(turnId, 'CA2', 5)).resolves.toEqual({ status: 'unknown' });
  });
});
