import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MongooseModule } from '@nestjs/mongoose';
import { AlertLog, AlertLogSchema } from './alerts.schema';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { AlertsScheduler } from './alerts.scheduler';
import { WeatherService } from './weather/weather.service';
import { UsersModule } from '../users/users.module';
import { TelegramModule } from '../telegram/telegram.module';

@Module({
  imports: [
    UsersModule,
    TelegramModule,
    HttpModule,
    MongooseModule.forFeature([
      { name: AlertLog.name, schema: AlertLogSchema },
    ]),
  ],
  controllers: [AlertsController],
  providers: [AlertsService, AlertsScheduler, WeatherService],
  exports: [AlertsService, AlertsScheduler],
})
export class AlertsModule {}
