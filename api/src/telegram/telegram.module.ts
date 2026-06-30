import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { UsersModule } from '../users/users.module';
import { WeatherService } from '../alerts/weather/weather.service';
import { TelegramService } from './telegram.service';

@Module({
  imports: [UsersModule, HttpModule],
  providers: [TelegramService, WeatherService],
  exports: [TelegramService],
})
export class TelegramModule {}
