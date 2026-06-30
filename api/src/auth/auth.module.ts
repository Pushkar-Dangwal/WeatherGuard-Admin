import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthenticatedGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { SessionSerializer } from './session.serializer';
import { GithubStrategy } from './strategies/github.strategy';
import { GoogleStrategy } from './strategies/google.strategy';

@Module({
  imports: [PassportModule.register({ session: true }), UsersModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    GoogleStrategy,
    GithubStrategy,
    SessionSerializer,
    AuthenticatedGuard,
    RolesGuard,
  ],
  exports: [AuthService, AuthenticatedGuard, RolesGuard],
})
export class AuthModule {}
