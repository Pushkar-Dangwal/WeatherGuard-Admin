import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { UserDocument } from '../../users/users.schema';

type SessionRequest = Request & {
  user?: UserDocument;
};

@Injectable()
export class AuthenticatedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<SessionRequest>();

    if (
      typeof request.isAuthenticated !== 'function' ||
      !request.isAuthenticated()
    ) {
      throw new UnauthorizedException('Not authenticated');
    }

    if (!request.user) {
      throw new UnauthorizedException('Not authenticated');
    }

    return true;
  }
}
