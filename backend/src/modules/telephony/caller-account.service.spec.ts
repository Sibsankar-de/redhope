import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Gender, UserRole } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { CallerAccountService } from './caller-account.service.js';

function setup() {
  const user = { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn() };
  return { user, service: new CallerAccountService({ user } as unknown as PrismaService) };
}

describe('CallerAccountService', () => {
  it('matches only a single active app-user account across phone spellings', async () => {
    const { user, service } = setup();
    user.findMany.mockResolvedValue([{ id: 'u1', name: 'Ravi', city: null, state: null }]);

    await expect(service.findByPhone('+919876543210')).resolves.toMatchObject({ id: 'u1' });
    expect(user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          phone: { in: expect.arrayContaining(['+919876543210', '9876543210']) },
          role: UserRole.USER,
          isActive: true,
        },
        take: 2,
      }),
    );
  });

  it('does not guess when the number is ambiguous', async () => {
    const { user, service } = setup();
    user.findMany.mockResolvedValue([{ id: 'u1' }, { id: 'u2' }]);
    await expect(service.findByPhone('+919876543210')).resolves.toBeNull();
  });

  it('refuses to register a number already linked to any account', async () => {
    const { user, service } = setup();
    user.findFirst.mockResolvedValue({ id: 'org-owner' });
    await expect(
      service.register('+919876543210', {
        fullName: 'Asha',
        gender: Gender.FEMALE,
        age: 30,
        city: 'Kolkata',
        state: 'WB',
        preferredLanguage: 'en',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(user.create).not.toHaveBeenCalled();
  });

  it('creates an app-user account with the caller number and an unusable password', async () => {
    const { user, service } = setup();
    user.findFirst.mockResolvedValue(null);
    user.create.mockResolvedValue({ id: 'u9', name: 'Asha', city: 'Kolkata', state: 'WB' });

    await service.register('+91 98765 43210', {
      fullName: 'Asha',
      gender: Gender.FEMALE,
      age: 30,
      city: 'Kolkata',
      state: 'WB',
      preferredLanguage: 'en',
    });

    const data = user.create.mock.calls[0]![0].data;
    expect(data).toMatchObject({ phone: '+919876543210', role: UserRole.USER, name: 'Asha' });
    expect(data.passwordHash).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
  });
});
