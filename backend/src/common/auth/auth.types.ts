import type { Request } from 'express';
import { UserRole } from '../../generated/prisma/client.js';

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  role: UserRole;
  isActive: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
