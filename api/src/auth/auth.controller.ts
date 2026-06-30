import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { AuthenticatedGuard } from './guards/auth.guard';
import { AuthService } from './auth.service';
import { UserDocument } from '../users/users.schema';

type SessionRequest = Request & {
  user: UserDocument;
  logIn: (user: UserDocument, callback: (err: Error | null) => void) => void;
  session: Request['session'] & { save: (cb: (err?: Error) => void) => void };
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth(): void {
    // Passport initiates OAuth redirect
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(
    @Req() req: SessionRequest,
    @Res() res: Response,
  ): Promise<void> {
    await this.establishSession(req);
    const redirectPath = this.authService.getRedirectPath(req.user);
    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:5173',
    );
    res.redirect(`${frontendUrl}${redirectPath}`);
  }

  @Get('github')
  @UseGuards(AuthGuard('github'))
  githubAuth(): void {
    // Passport initiates OAuth redirect
  }

  @Get('github/callback')
  @UseGuards(AuthGuard('github'))
  async githubCallback(
    @Req() req: SessionRequest,
    @Res() res: Response,
  ): Promise<void> {
    await this.establishSession(req);
    const redirectPath = this.authService.getRedirectPath(req.user);
    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:5173',
    );
    res.redirect(`${frontendUrl}${redirectPath}`);
  }

  @Get('me')
  @UseGuards(AuthenticatedGuard)
  getMe(@Req() req: SessionRequest) {
    return this.authService.sanitizeUser(req.user);
  }

  @Get('logout')
  @UseGuards(AuthenticatedGuard)
  logout(@Req() req: SessionRequest, @Res() res: Response): void {
    req.logout(() => {
      req.session.destroy((destroyErr) => {
        if (destroyErr) {
          res.status(500).json({ message: 'Session destroy failed' });
          return;
        }

        res.clearCookie('connect.sid', { path: '/' });
        res.json({ message: 'Logged out' });
      });
    });
  }

  /** @Res() bypasses Nest response handling — must logIn + save session manually */
  private establishSession(req: SessionRequest): Promise<void> {
    return new Promise((resolve, reject) => {
      req.logIn(req.user, (loginErr) => {
        if (loginErr) {
          reject(
            loginErr instanceof Error ? loginErr : new Error(String(loginErr)),
          );
          return;
        }

        req.session.save((saveErr?: Error) => {
          if (saveErr) {
            reject(
              saveErr instanceof Error ? saveErr : new Error(String(saveErr)),
            );
            return;
          }
          resolve();
        });
      });
    });
  }
}
