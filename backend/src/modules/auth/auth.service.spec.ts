import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { hashPassword } from '../../common/crypto/password.js';
import { OrganizationType, UserRole } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  it('registers a new user and issues an access token', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'u1',
          email: 'user@example.com',
          name: 'User One',
          role: UserRole.USER,
          isActive: true,
        }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(prisma);
    const result = await service.registerUser({
      email: 'user@example.com',
      phone: '+919876543210',
      password: 'Password123!',
      name: 'User One',
      age: 26,
      gender: 'MALE',
    });

    expect(result.user.id).toBe('u1');
    expect(result.accessToken).toBeTypeOf('string');
  });

  it('allows registration with phone number only (no email)', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'u-phone',
          email: null,
          phone: '+919876543210',
          name: 'Phone User',
          age: 24,
          gender: 'FEMALE',
          role: UserRole.USER,
          isActive: true,
        }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(prisma);
    const result = await service.registerUser({
      phone: '+919876543210',
      password: 'Password123!',
      name: 'Phone User',
      age: 24,
      gender: 'FEMALE',
    });

    expect(result.user.id).toBe('u-phone');
    expect(result.user.email).toBeNull();
    expect(result.accessToken).toBeTypeOf('string');
  });

  it('rejects duplicate email registration', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'existing' }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(prisma);
    await expect(
      service.registerUser({
        email: 'user@example.com',
        phone: '+919876543210',
        password: 'Password123!',
        name: 'User One',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in valid user and rejects wrong password', async () => {
    const passwordHash = await hashPassword('Password123!');
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'u1',
          email: 'user@example.com',
          name: 'User One',
          role: UserRole.USER,
          isActive: true,
          passwordHash,
        }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(prisma);
    const loginResult = await service.login({
      email: 'user@example.com',
      password: 'Password123!',
    });
    expect(loginResult.accessToken).toBeTypeOf('string');

    await expect(
      service.login({
        email: 'user@example.com',
        password: 'WrongPassword!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('registers an organization with 8 initialized blood inventory rows', async () => {
    const tx = {
      user: {
        create: vi.fn().mockResolvedValue({
          id: 'org-owner-1',
          email: 'owner@bank.org',
          name: 'Owner',
          role: UserRole.ORGANIZATION,
          isActive: true,
        }),
      },
      organization: {
        create: vi.fn().mockResolvedValue({
          id: 'org-1',
          ownerId: 'org-owner-1',
          name: 'Hope Blood Bank',
          type: OrganizationType.BLOOD_BANK,
        }),
      },
    };
    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(null) },
      $transaction: vi.fn(
        async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx),
      ),
    } as unknown as PrismaService;

    const service = new AuthService(prisma);
    const result = await service.registerOrganization({
      email: 'owner@bank.org',
      password: 'Password123!',
      name: 'Owner',
      organizationName: 'Hope Blood Bank',
      type: OrganizationType.BLOOD_BANK,
      orgPhone: '9876543210',
      orgEmail: 'contact@bank.org',
      address: '12 Main St',
      city: 'Kolkata',
      state: 'WB',
    });

    expect(result.organization.id).toBe('org-1');
    expect(result.accessToken).toBeTypeOf('string');
    const createArgs = tx.organization.create.mock.calls[0]?.[0] as {
      data: { inventories: { create: unknown[] } };
    };
    expect(createArgs.data.inventories.create).toHaveLength(8);
  });
});
