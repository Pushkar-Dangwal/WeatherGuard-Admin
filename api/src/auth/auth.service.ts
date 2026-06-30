import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/users.schema';

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  getRedirectPath(user: UserDocument): string {
    if (user.status === 'rejected') {
      return '/login?error=rejected';
    }

    if (user.role === 'admin') {
      return '/dashboard/users';
    }

    if (user.status === 'approved') {
      return '/dashboard';
    }

    if (!user.location) {
      return '/request-access';
    }

    return '/pending';
  }

  sanitizeUser(user: UserDocument): Record<string, unknown> {
    return this.usersService.sanitizeUser(user);
  }
}
