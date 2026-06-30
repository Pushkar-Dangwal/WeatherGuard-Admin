import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-github2';
import { UsersService } from '../../users/users.service';
import { UserDocument } from '../../users/users.schema';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(private readonly usersService: UsersService) {
    super({
      clientID: process.env.GITHUB_CLIENT_ID ?? '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? '',
      callbackURL: process.env.GITHUB_CALLBACK_URL ?? '',
      scope: ['user:email'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<UserDocument> {
    const rawEmail =
      profile.emails?.[0]?.value ??
      `${profile.username}@users.noreply.github.com`;
    const email = rawEmail.trim().toLowerCase();

    return this.usersService.findOrCreate({
      email,
      name: profile.displayName ?? profile.username ?? email,
      avatarUrl: profile.photos?.[0]?.value ?? '',
      provider: 'github',
      providerId: profile.id,
    });
  }
}
