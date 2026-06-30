import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AlertLog, AlertLogDocument } from '../alerts/alerts.schema';
import { AlertsService } from '../alerts/alerts.service';
import { ListUsersQuery, UsersService } from '../users/users.service';
import { UserDocument, UserStatus } from '../users/users.schema';
import type { UserRole } from '../users/users.schema';

export interface ListAlertLogsQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedAlertLogs {
  data: AlertLogDocument[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly usersService: UsersService,
    private readonly alertsService: AlertsService,
    @InjectModel(AlertLog.name)
    private readonly alertLogModel: Model<AlertLogDocument>,
  ) {}

  listUsers(query: ListUsersQuery) {
    return this.usersService.listUsers(query);
  }

  approve(id: string, adminId: string): Promise<UserDocument> {
    return this.usersService.setStatus(id, 'approved', adminId);
  }

  reject(id: string): Promise<UserDocument> {
    return this.usersService.setStatus(id, 'rejected');
  }

  updateRole(id: string, role: UserRole): Promise<UserDocument> {
    return this.usersService.setRole(id, role);
  }

  async deleteUser(id: string): Promise<void> {
    await this.usersService.deleteUser(id);
  }

  sendCurrentWeather(id: string): Promise<AlertLogDocument> {
    return this.alertsService.sendCurrentWeatherToUser(id);
  }

  async getAlertLogs(query: ListAlertLogsQuery): Promise<PaginatedAlertLogs> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.alertLogModel
        .find()
        .sort({ sentAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'email name')
        .exec(),
      this.alertLogModel.countDocuments().exec(),
    ]);

    return { data, total, page, limit };
  }
}

export interface AdminUsersQueryDto {
  status?: UserStatus;
  page?: number;
  limit?: number;
}
