import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import * as cron from 'node-cron';
import { AlertsService } from './alerts.service';

interface ScheduledAlertTask {
  stop: () => void;
  destroy?: () => void;
}

@Injectable()
export class AlertsScheduler implements OnModuleInit {
  private readonly logger = new Logger(AlertsScheduler.name);
  private readonly defaultCronExpression = '0 7 * * *';
  private readonly defaultTimeLabel = '7:00 AM';
  private task: ScheduledAlertTask | null = null;
  private cronExpression = this.defaultCronExpression;

  constructor(private readonly alertsService: AlertsService) {}

  onModuleInit(): void {
    this.scheduleDailyAlerts(this.defaultCronExpression, this.defaultTimeLabel);
  }

  private scheduleDailyAlerts(cronExpression: string, timeLabel: string): void {
    if (this.task) {
      this.task.stop();
      this.task.destroy?.();
    }

    this.task = cron.schedule(cronExpression, () => {
      this.logger.log('Running daily weather alert cron job');
      void this.alertsService.sendDailyAlerts();
    });
    this.cronExpression = cronExpression;
    this.alertsService.setDailyAlertTimeLabel(timeLabel);

    this.logger.log(
      `Daily weather alerts scheduled: ${cronExpression} (${timeLabel})`,
    );
  }
}
