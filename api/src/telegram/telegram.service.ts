import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Telegraf } from 'telegraf';
import { WeatherService } from '../alerts/weather/weather.service';
import { UsersService } from '../users/users.service';
import { registerTelegramCommands } from './telegram.commands';

@Injectable()
export class TelegramService implements OnModuleInit {
  private readonly logger = new Logger(TelegramService.name);
  private bot: Telegraf | null = null;

  constructor(
    private readonly usersService: UsersService,
    private readonly weatherService: WeatherService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  onModuleInit(): void {
    this.startBot();
  }

  startBot(): void {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN not set — bot disabled');
      return;
    }

    try {
      // Support for SOCKS5 proxy if Telegram is blocked
      const proxyConfig = process.env.TELEGRAM_PROXY_HOST
        ? {
            agent: this.createProxyAgent(),
            telegram: {
              agent: this.createProxyAgent(),
            },
          }
        : undefined;

      this.bot = new Telegraf(token, proxyConfig);

      registerTelegramCommands(
        this.bot,
        this.usersService,
        this.weatherService,
        this.eventEmitter,
      );

      // ASSUMPTION: polling in dev; set TELEGRAM_WEBHOOK_URL for production webhook mode
      const webhookUrl = process.env.TELEGRAM_WEBHOOK_URL;
      if (webhookUrl) {
        void this.bot.telegram.setWebhook(webhookUrl).then(() => {
          this.logger.log('Telegram webhook registered');
        }).catch((err) => {
          this.logger.error('Failed to set Telegram webhook', err?.message);
        });
      } else {
        void this.bot.launch().then(() => {
          this.logger.log('Telegram bot started in polling mode');
        }).catch((err) => {
          this.logger.error('Failed to start Telegram bot (network issue or firewall). Set TELEGRAM_PROXY_HOST if behind firewall.', err?.message);
        });
      }
    } catch (error) {
      this.logger.error('Failed to initialize Telegram bot', error instanceof Error ? error.message : error);
      this.bot = null;
    }
  }

  private createProxyAgent() {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { SocksProxyAgent } = require('socks-proxy-agent');
    const proxyHost = process.env.TELEGRAM_PROXY_HOST;
    const proxyPort = process.env.TELEGRAM_PROXY_PORT || '1080';
    const proxyUrl = `socks5://${proxyHost}:${proxyPort}`;
    return new SocksProxyAgent(proxyUrl);
  }

  async send(chatId: string, message: string): Promise<boolean> {
    if (!this.bot) {
      this.logger.warn('Telegram bot not initialized — message not sent');
      return false;
    }

    try {
      await this.bot.telegram.sendMessage(chatId, message);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send Telegram message to ${chatId}`, error);
      return false;
    }
  }
}
