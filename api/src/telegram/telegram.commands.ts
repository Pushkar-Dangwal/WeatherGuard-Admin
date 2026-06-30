import { Context, Telegraf } from 'telegraf';
import { UsersService } from '../users/users.service';
import { WeatherService } from '../alerts/weather/weather.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserApprovedEvent } from '../users/events/user.events';

export function registerTelegramCommands(
  bot: Telegraf,
  usersService: UsersService,
  weatherService: WeatherService,
  eventEmitter: EventEmitter2,
): void {
  bot.start(async (ctx: Context) => {
    const messageText =
      ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    const parts = messageText.split(' ');
    const userId = parts[1]?.trim();

    if (!userId) {
      await ctx.reply(
        'Welcome to WeatherGuard! Link your account from the admin panel using the deep link provided after login.',
      );
      return;
    }

    const chatId = ctx.chat?.id?.toString();
    if (!chatId) {
      await ctx.reply('Unable to read chat ID.');
      return;
    }

    const username = ctx.from?.username ?? ctx.from?.first_name ?? null;

    try {
      const user = await usersService.linkTelegram(userId, chatId, username);

      if (user.status === 'approved') {
        // ASSUMPTION: user approved before linking gets approval notice on /start
        const payload: UserApprovedEvent = {
          userId: user._id.toString(),
          telegramChatId: chatId,
        };
        eventEmitter.emit('user.approved', payload);
      }

      await ctx.reply(
        `Account linked successfully! You will receive weather alerts for ${user.location?.city ?? 'your location once set'}.`,
      );
    } catch {
      await ctx.reply(
        'Failed to link account. Please check your link and try again.',
      );
    }
  });

  bot.command('status', async (ctx: Context) => {
    const chatId = ctx.chat?.id?.toString();
    if (!chatId) {
      await ctx.reply('Unable to read chat ID.');
      return;
    }

    const user = await usersService.findByTelegramChatId(chatId);
    if (!user) {
      await ctx.reply(
        'No linked WeatherGuard account found. Use /start with your link token.',
      );
      return;
    }

    if (user.status !== 'approved') {
      await ctx.reply('Your account is not yet approved for weather alerts.');
      return;
    }

    if (!user.location) {
      await ctx.reply(
        'No location set on your account. Update it in the admin panel.',
      );
      return;
    }

    try {
      const weather = await weatherService.getCurrentWeather(user.location);
      await ctx.reply(weatherService.formatStatusMessage(weather));
    } catch {
      await ctx.reply('Failed to fetch weather data. Please try again later.');
    }
  });

  bot.command('unsubscribe', async (ctx: Context) => {
    const chatId = ctx.chat?.id?.toString();
    if (!chatId) {
      await ctx.reply('Unable to read chat ID.');
      return;
    }

    const user = await usersService.unlinkTelegram(chatId);
    if (!user) {
      await ctx.reply('No linked account found.');
      return;
    }

    await ctx.reply('You have been unsubscribed from WeatherGuard alerts.');
  });

  bot.catch((err: unknown, ctx: Context) => {
    console.error('Telegram bot error:', err);
    void ctx
      .reply('An error occurred. Please try again later.')
      .catch(() => undefined);
  });
}
