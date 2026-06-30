import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthenticatedGuard } from '../auth/guards/auth.guard';
import { UpdateLocationDto } from './dto/update-location.dto';
import { UserDocument } from './users.schema';
import { UsersService } from './users.service';

type SessionRequest = Request & {
  user: UserDocument;
};

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(AuthenticatedGuard)
  getMe(@Req() req: SessionRequest) {
    return this.usersService.sanitizeUser(req.user);
  }

  @Post('request-access')
  @UseGuards(AuthenticatedGuard)
  async requestAccess(
    @Req() req: SessionRequest,
    @Body() dto: UpdateLocationDto,
  ) {
    const user = await this.usersService.requestAccess(
      req.user._id.toString(),
      dto,
    );
    return this.usersService.sanitizeUser(user);
  }
}
