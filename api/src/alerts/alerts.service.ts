import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AlertLog,
  AlertLogDocument,
  AlertPayload,
  AlertType,
} from './alerts.schema';
import { WeatherService } from './weather/weather.service';
import type { WeatherData } from './weather/weather.service';
import { TelegramService } from '../telegram/telegram.service';
import type { UserApprovedEvent } from '../users/events/user.events';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/users.schema';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);
  private dailyAlertTimeLabel = process.env.DAILY_ALERT_TIME_LABEL ?? '7:00 AM';

  constructor(
    private readonly usersService: UsersService,
    private readonly telegramService: TelegramService,
    private readonly weatherService: WeatherService,
    @InjectModel(AlertLog.name)
    private readonly alertLogModel: Model<AlertLogDocument>,
  ) {}

  private async getEligibleUsers(): Promise<UserDocument[]> {
    return this.usersService.findApprovedWithTelegram();
  }

  setDailyAlertTimeLabel(timeLabel: string): void {
    this.dailyAlertTimeLabel = timeLabel;
  }

  getDailyAlertTimeLabel(): string {
    return this.dailyAlertTimeLabel;
  }

  @OnEvent('user.approved')
  async handleUserApproved(payload: UserApprovedEvent): Promise<void> {
    if (!payload.telegramChatId) {
      this.logger.log(
        `User ${payload.userId} approved but no Telegram linked yet`,
      );
      return;
    }

    const user = await this.usersService.findById(payload.userId);
    if (!user || user.status !== 'approved') {
      return;
    }

    const message =
      `🎉 Your WeatherGuard access has been approved!\n` +
      `You will receive daily weather alerts at 7:00 AM for ${user.location?.city ?? 'your location'}.`;

    await this.sendAndLog(
      user,
      payload.telegramChatId,
      'approval_notice',
      message,
      { message },
    );
  }

  async sendDailyAlerts(): Promise<void> {
    const users = await this.getEligibleUsers();
    this.logger.log(`Sending daily alerts to ${users.length} users`);

    for (const user of users) {
      await this.sendDailyAlertForUser(user);
    }
  }

  async sendCurrentWeatherToUser(userId: string): Promise<AlertLogDocument> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status !== 'approved') {
      throw new BadRequestException('User must be approved first');
    }

    if (!user.telegramChatId) {
      throw new BadRequestException('User has not linked Telegram');
    }

    if (!user.location) {
      throw new BadRequestException('User has not set a location');
    }

    try {
      const weather = await this.weatherService.getCurrentWeather(
        user.location,
      );
      const message = this.weatherService.formatStatusMessage(weather);

      return this.sendAndLog(
        user,
        user.telegramChatId,
        'manual_current_weather',
        message,
        {
          temperature: weather.temperature,
          condition: weather.condition,
          windSpeed: weather.windSpeed,
          message,
        },
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      return this.logAlert({
        userId: user._id,
        telegramChatId: user.telegramChatId,
        alertType: 'manual_current_weather',
        payload: { message: 'Failed to fetch current weather' },
        status: 'failed',
        errorMessage,
      });
    }
  }

  async getCurrentWeatherForUser(userId: string): Promise<WeatherData> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status !== 'approved') {
      throw new BadRequestException('User must be approved first');
    }

    if (!user.location) {
      throw new BadRequestException('User has not set a location');
    }

    return this.weatherService.getCurrentWeather(user.location);
  }

  private async sendDailyAlertForUser(user: UserDocument): Promise<void> {
    if (user.status !== 'approved' || !user.telegramChatId || !user.location) {
      return;
    }

    try {
      const weather = await this.weatherService.getCurrentWeather(
        user.location,
      );
      const dailyMessage = this.weatherService.formatDailyMessage(weather);

      await this.sendAndLog(
        user,
        user.telegramChatId,
        'daily_forecast',
        dailyMessage,
        {
          temperature: weather.temperature,
          condition: weather.condition,
          windSpeed: weather.windSpeed,
          message: dailyMessage,
        },
      );

      if (this.weatherService.isSevereWeather(weather)) {
        const severeMessage = this.weatherService.formatSevereMessage(weather);
        await this.sendAndLog(
          user,
          user.telegramChatId,
          'severe_warning',
          severeMessage,
          {
            temperature: weather.temperature,
            condition: weather.condition,
            windSpeed: weather.windSpeed,
            message: severeMessage,
          },
        );
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      await this.logAlert({
        userId: user._id,
        telegramChatId: user.telegramChatId,
        alertType: 'daily_forecast',
        payload: { message: 'Failed to fetch weather' },
        status: 'failed',
        errorMessage,
      });
    }
  }

  private async sendAndLog(
    user: UserDocument,
    chatId: string,
    alertType: AlertType,
    message: string,
    payload: AlertPayload,
  ): Promise<AlertLogDocument> {
    if (user.status !== 'approved') {
      throw new BadRequestException('User must be approved first');
    }

    const sent = await this.telegramService.send(chatId, message);

    return this.logAlert({
      userId: user._id,
      telegramChatId: chatId,
      alertType,
      payload,
      status: sent ? 'sent' : 'failed',
      errorMessage: sent ? null : 'Telegram send failed',
    });
  }

  private async logAlert(params: {
    userId: Types.ObjectId;
    telegramChatId: string;
    alertType: AlertType;
    payload: AlertPayload;
    status: 'sent' | 'failed';
    errorMessage: string | null;
  }): Promise<AlertLogDocument> {
    const log = new this.alertLogModel({
      userId: params.userId,
      telegramChatId: params.telegramChatId,
      alertType: params.alertType,
      payload: params.payload,
      sentAt: new Date(),
      status: params.status,
      errorMessage: params.errorMessage,
    });

    return log.save();
  }
}
