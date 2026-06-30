import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy, VerifyCallback } from 'passport-google-oauth20';
import { UsersService } from '../../users/users.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private readonly usersService: UsersService) {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      callbackURL: process.env.GOOGLE_CALLBACK_URL ?? '',
      scope: ['email', 'profile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<void> {
    try {
      const email = profile.emails?.[0]?.value?.trim().toLowerCase();
      if (!email) {
        done(new Error('Google account has no email'), undefined);
        return;
      }

      const user = await this.usersService.findOrCreate({
        email,
        name: profile.displayName ?? email,
        avatarUrl: profile.photos?.[0]?.value ?? '',
        provider: 'google',
        providerId: profile.id,
      });

      done(null, user);
    } catch (error) {
      done(error as Error, undefined);
    }
  }
}
