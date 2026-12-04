import { ConflictException, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { hashPassword } from '../../common/crypto/password.js';
import {
  normalizePhone,
  phoneLookupCandidates,
} from '../../common/phone/phone-number.js';
import { Gender, UserRole } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface CallerAccount {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
}

export interface CallerRegistration {
  fullName: string;
  gender: Gender;
  age: number;
  city: string;
  state: string;
  address?: string;
  preferredLanguage: string;
}

@Injectable()
export class CallerAccountService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The active app-user account whose phone matches the caller, if exactly
   * one does. Organization and admin accounts are never matched, so a phone
   * call can only ever act as an individual user.
   */
  async findByPhone(phone: string): Promise<CallerAccount | null> {
    const candidates = phoneLookupCandidates(phone);
    if (candidates.length === 0) {
      return null;
    }
    const matches = await this.prisma.user.findMany({
      where: {
        phone: { in: candidates },
        role: UserRole.USER,
        isActive: true,
      },
      select: { id: true, name: true, city: true, state: true },
      take: 2,
    });
    return matches.length === 1 ? matches[0]! : null;
  }

  findById(userId: string): Promise<CallerAccount | null> {
    return this.prisma.user.findFirst({
      where: { id: userId, role: UserRole.USER, isActive: true },
      select: { id: true, name: true, city: true, state: true },
    });
  }

  /**
   * Creates an app-user account for a caller. It gets an unguessable random
   * password, so it cannot be signed into until a password is set.
   */
  async register(phone: string, details: CallerRegistration): Promise<CallerAccount> {
    const existing = await this.prisma.user.findFirst({
      where: { phone: { in: phoneLookupCandidates(phone) } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'This phone number is already linked to a RedHope account.',
      );
    }

    return this.prisma.user.create({
      data: {
        name: details.fullName,
        phone: normalizePhone(phone),
        gender: details.gender,
        age: details.age,
        city: details.city,
        state: details.state,
        address: details.address,
        preferredLanguage: details.preferredLanguage,
        role: UserRole.USER,
        passwordHash: await hashPassword(randomBytes(32).toString('hex')),
      },
      select: { id: true, name: true, city: true, state: true },
    });
  }
}
