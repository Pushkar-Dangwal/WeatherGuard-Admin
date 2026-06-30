import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthenticatedGuard } from '../auth/guards/auth.guard';
import { UserDocument } from '../users/users.schema';
import { AlertsService } from './alerts.service';

type SessionRequest = Request & {
  user: UserDocument;
};

@Controller('alerts')
@UseGuards(AuthenticatedGuard)
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get('current-weather')
  getCurrentWeather(@Req() req: SessionRequest) {
    return this.alertsService.getCurrentWeatherForUser(req.user._id.toString());
  }
}
