import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { Types } from 'mongoose';
import { AuthenticatedGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserDocument } from '../users/users.schema';
import { UsersService } from '../users/users.service';
import { AlertLogDocument } from '../alerts/alerts.schema';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { AdminService } from './admin.service';

type SessionRequest = Request & {
  user: UserDocument;
};

@Controller('admin')
@UseGuards(AuthenticatedGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly usersService: UsersService,
  ) {}

  @Get('users')
  async listUsers(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.adminService.listUsers({
      status: status as 'pending' | 'approved' | 'rejected' | undefined,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });

    return {
      ...result,
      data: result.data.map((user) => this.usersService.sanitizeUser(user)),
    };
  }

  @Patch('users/:id/approve')
  async approveUser(@Param('id') id: string, @Req() req: SessionRequest) {
    const user = await this.adminService.approve(id, req.user._id.toString());
    return this.usersService.sanitizeUser(user);
  }

  @Patch('users/:id/reject')
  async rejectUser(@Param('id') id: string) {
    const user = await this.adminService.reject(id);
    return this.usersService.sanitizeUser(user);
  }

  @Patch('users/:id/role')
  async updateUserRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
    @Req() req: SessionRequest,
  ) {
    if (id === req.user._id.toString()) {
      throw new BadRequestException('Admins cannot change their own role');
    }

    const user = await this.adminService.updateRole(id, dto.role);
    return this.usersService.sanitizeUser(user);
  }

  @Delete('users/:id')
  async deleteUser(@Param('id') id: string, @Req() req: SessionRequest) {
    if (id === req.user._id.toString()) {
      throw new BadRequestException('Admins cannot delete their own account');
    }

    await this.adminService.deleteUser(id);
    return { deleted: true };
  }

  @Patch('users/:id/send-current-weather')
  async sendCurrentWeather(@Param('id') id: string) {
    const log = await this.adminService.sendCurrentWeather(id);
    return this.serializeAlertLog(log);
  }

  @Get('alert-logs')
  async getAlertLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.adminService.getAlertLogs({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });

    return {
      ...result,
      data: result.data.map((log) => this.serializeAlertLog(log)),
    };
  }

  private serializeAlertLog(log: AlertLogDocument) {
    return {
      _id: log._id.toString(),
      userId: this.resolveUserId(log.userId),
      telegramChatId: log.telegramChatId,
      alertType: log.alertType,
      payload: log.payload,
      sentAt: log.sentAt.toISOString(),
      status: log.status,
      errorMessage: log.errorMessage,
    };
  }

  private resolveUserId(
    userId: Types.ObjectId | UserDocument | string,
  ): string {
    if (userId instanceof Types.ObjectId) {
      return userId.toString();
    }

    if (typeof userId === 'object' && userId !== null && '_id' in userId) {
      return userId._id.toString();
    }

    return String(userId);
  }
}
