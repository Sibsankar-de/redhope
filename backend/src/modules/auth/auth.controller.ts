import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser, Public } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { AuthService } from './auth.service.js';
import {
  loginSchema,
  registerOrganizationSchema,
  registerUserSchema,
  type LoginDto,
  type RegisterOrganizationDto,
  type RegisterUserDto,
} from './schemas/auth.schemas.js';

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  register(@Body({ schema: registerUserSchema }) dto: RegisterUserDto) {
    return this.authService.registerUser(dto);
  }

  @Public()
  @Post('login')
  login(@Body({ schema: loginSchema }) dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('register-organization')
  registerOrganization(
    @Body({ schema: registerOrganizationSchema }) dto: RegisterOrganizationDto,
  ) {
    return this.authService.registerOrganization(dto);
  }

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user.id);
  }
}
