import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { settings } from '../../config/settings.js';
import { UserRole } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { signJwt } from '../crypto/jwt.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';

function createContext(
  request: Partial<AuthenticatedRequest>,
): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard & RolesGuard', () => {
  it('allows public routes without token', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(true),
    } as unknown as Reflector;
    const prisma = {} as PrismaService;
    const guard = new JwtAuthGuard(reflector, prisma);

    await expect(guard.canActivate(createContext({ headers: {} }))).resolves.toBe(
      true,
    );
  });

  it('attaches authenticated user for valid bearer token', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'u1',
          email: 'a@b.com',
          role: UserRole.USER,
          isActive: true,
        }),
      },
    } as unknown as PrismaService;
    const guard = new JwtAuthGuard(reflector, prisma);

    const token = signJwt(
      { sub: 'u1', email: 'a@b.com', role: UserRole.USER },
      settings.JWT_SECRET,
      3600,
    );
    const req: Partial<AuthenticatedRequest> = {
      headers: { authorization: `Bearer ${token}` },
    };

    await expect(guard.canActivate(createContext(req))).resolves.toBe(true);
    expect(req.user?.id).toBe('u1');
  });

  it('rejects missing token on protected route', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, {} as PrismaService);

    await expect(
      guard.canActivate(createContext({ headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('enforces required roles in RolesGuard', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([UserRole.ADMIN]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(
      guard.canActivate(
        createContext({
          user: {
            id: 'u1',
            email: 'a@b.com',
            role: UserRole.ADMIN,
            isActive: true,
          },
        }),
      ),
    ).toBe(true);

    expect(() =>
      guard.canActivate(
        createContext({
          user: {
            id: 'u2',
            email: 'u@b.com',
            role: UserRole.USER,
            isActive: true,
          },
        }),
      ),
    ).toThrow(ForbiddenException);
  });
});
