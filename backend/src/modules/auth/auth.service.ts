import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { signJwt } from '../../common/crypto/jwt.js';
import { hashPassword, verifyPassword } from '../../common/crypto/password.js';
import { ALL_BLOOD_GROUPS } from '../../common/schemas/common.schemas.js';
import { settings } from '../../config/settings.js';
import {
  AvailabilityStatus,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  LoginDto,
  RegisterOrganizationDto,
  RegisterUserDto,
} from './schemas/auth.schemas.js';

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  role: true,
  isActive: true,
  city: true,
  state: true,
  address: true,
  latitude: true,
  longitude: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async registerUser(dto: RegisterUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await hashPassword(dto.password);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        phone: dto.phone,
        role: UserRole.USER,
        city: dto.city,
        state: dto.state,
        address: dto.address,
        latitude: dto.latitude,
        longitude: dto.longitude,
      },
      select: USER_PUBLIC_SELECT,
    });

    const accessToken = this.issueAccessToken(user);
    return { user, accessToken };
  }

  async login(dto: LoginDto) {
    const userWithSecret = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        ...USER_PUBLIC_SELECT,
        passwordHash: true,
      },
    });

    if (!userWithSecret) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!userWithSecret.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    const valid = await verifyPassword(
      dto.password,
      userWithSecret.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { passwordHash: _passwordHash, ...user } = userWithSecret;
    const accessToken = this.issueAccessToken(user);
    return { user, accessToken };
  }

  async registerOrganization(dto: RegisterOrganizationDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await hashPassword(dto.password);

    const { user, organization } = await this.prisma.$transaction(
      async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            email: dto.email,
            passwordHash,
            name: dto.name,
            phone: dto.phone,
            role: UserRole.ORGANIZATION,
            city: dto.city,
            state: dto.state,
            address: dto.address,
            latitude: dto.latitude,
            longitude: dto.longitude,
          },
          select: USER_PUBLIC_SELECT,
        });

        const createdOrg = await tx.organization.create({
          data: {
            ownerId: createdUser.id,
            name: dto.organizationName,
            type: dto.type,
            description: dto.description,
            phone: dto.orgPhone,
            email: dto.orgEmail,
            address: dto.address,
            city: dto.city,
            state: dto.state,
            postalCode: dto.postalCode,
            latitude: dto.latitude,
            longitude: dto.longitude,
            licenseNumber: dto.licenseNumber,
            operatingHours: dto.operatingHours,
            verificationStatus: VerificationStatus.PENDING,
            inventories: {
              create: ALL_BLOOD_GROUPS.map((bloodGroup) => ({
                bloodGroup,
                unitsAvailable: 0,
                status: AvailabilityStatus.OUT_OF_STOCK,
              })),
            },
          },
        });

        return { user: createdUser, organization: createdOrg };
      },
    );

    const accessToken = this.issueAccessToken(user);
    return { user, organization, accessToken };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_PUBLIC_SELECT,
        organization: {
          select: {
            id: true,
            name: true,
            type: true,
            verificationStatus: true,
            city: true,
            state: true,
          },
        },
        donorProfile: {
          select: {
            id: true,
            bloodGroup: true,
            isAvailable: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  private issueAccessToken(user: {
    id: string;
    email: string;
    role: UserRole;
  }): string {
    return signJwt(
      { sub: user.id, email: user.email, role: user.role },
      settings.JWT_SECRET,
      settings.JWT_EXPIRES_IN_SECONDS,
    );
  }
}
