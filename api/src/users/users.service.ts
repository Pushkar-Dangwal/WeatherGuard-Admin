import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';
import { User, UserDocument, UserStatus } from './users.schema';
import type { UserRole } from './users.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateLocationDto } from './dto/update-location.dto';

import { UserApprovedEvent, UserRejectedEvent } from './events/user.events';

export interface ListUsersQuery {
  status?: UserStatus;
  page?: number;
  limit?: number;
}

export interface PaginatedUsers {
  data: UserDocument[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async findOrCreate(dto: CreateUserDto): Promise<UserDocument> {
    const email = dto.email.trim().toLowerCase();

    const byProvider = await this.userModel.findOne({
      provider: dto.provider,
      providerId: dto.providerId,
    });

    if (byProvider) {
      return this.syncOAuthProfile(byProvider, { ...dto, email });
    }

    const byEmail = await this.userModel.findOne({ email });

    if (byEmail) {
      // Same email, different OAuth provider — one account per email
      byEmail.provider = dto.provider;
      byEmail.providerId = dto.providerId;
      return this.syncOAuthProfile(byEmail, { ...dto, email }).save();
    }

    const user = new this.userModel({
      email,
      name: dto.name,
      avatarUrl: dto.avatarUrl ?? '',
      provider: dto.provider,
      providerId: dto.providerId,
      role: 'user',
      status: 'pending',
      requestedAt: new Date(),
    });

    return user.save();
  }

  private syncOAuthProfile(
    user: UserDocument,
    dto: CreateUserDto & { email: string },
  ): UserDocument {
    if (dto.name) {
      user.name = dto.name;
    }
    if (dto.avatarUrl) {
      user.avatarUrl = dto.avatarUrl;
    }
    return user;
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return this.userModel.findById(id).exec();
  }

  async findByTelegramChatId(chatId: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ telegramChatId: chatId }).exec();
  }

  async findApprovedWithTelegram(): Promise<UserDocument[]> {
    return this.userModel
      .find({
        status: 'approved',
        telegramChatId: { $ne: null },
      })
      .exec();
  }

  async listUsers(query: ListUsersQuery): Promise<PaginatedUsers> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (query.status) {
      filter.status = query.status;
    }

    const [data, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort({ requestedAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.userModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit };
  }

  async setStatus(
    id: string,
    status: UserStatus,
    approvedBy?: string,
  ): Promise<UserDocument> {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status === status) {
      return user;
    }

    user.status = status;

    if (status === 'approved') {
      user.approvedAt = new Date();
      user.approvedBy = approvedBy ? new Types.ObjectId(approvedBy) : null;
    } else if (status === 'rejected') {
      user.approvedAt = null;
      user.approvedBy = null;
    }

    const saved = await user.save();

    if (status === 'approved') {
      const payload: UserApprovedEvent = {
        userId: saved._id.toString(),
        telegramChatId: saved.telegramChatId,
      };
      this.eventEmitter.emit('user.approved', payload);
    } else if (status === 'rejected') {
      const payload: UserRejectedEvent = {
        userId: saved._id.toString(),
      };
      this.eventEmitter.emit('user.rejected', payload);
    }

    return saved;
  }

  async setRole(id: string, role: UserRole): Promise<UserDocument> {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.role = role;
    return user.save();
  }

  async deleteUser(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('User not found');
    }

    const result = await this.userModel.deleteOne({ _id: id }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException('User not found');
    }
  }

  async updateLocation(
    userId: string,
    dto: UpdateLocationDto,
  ): Promise<UserDocument> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status === 'rejected') {
      throw new BadRequestException('Rejected users cannot update location');
    }

    user.location = {
      city: dto.city,
      lat: dto.lat,
      lon: dto.lon,
    };

    if (user.status !== 'pending') {
      // ASSUMPTION: only pending users submit request-access; approved admins may update location
    }

    return user.save();
  }

  async requestAccess(
    userId: string,
    dto: UpdateLocationDto,
  ): Promise<UserDocument> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status === 'rejected') {
      throw new BadRequestException('Access has been denied');
    }

    user.location = {
      city: dto.city,
      lat: dto.lat,
      lon: dto.lon,
    };
    user.status = 'pending';
    user.requestedAt = new Date();

    return user.save();
  }

  async linkTelegram(
    userId: string,
    chatId: string,
    username: string | null,
  ): Promise<UserDocument> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.telegramChatId = chatId;
    user.telegramUsername = username;

    return user.save();
  }

  async unlinkTelegram(chatId: string): Promise<UserDocument | null> {
    const user = await this.userModel
      .findOne({ telegramChatId: chatId })
      .exec();
    if (!user) {
      return null;
    }

    user.telegramChatId = null;
    user.telegramUsername = null;

    return user.save();
  }

  sanitizeUser(user: UserDocument): Record<string, unknown> {
    return {
      _id: user._id.toString(),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      provider: user.provider,
      role: user.role,
      status: user.status,
      telegramChatId: user.telegramChatId,
      telegramUsername: user.telegramUsername,
      location: user.location,
      requestedAt: user.requestedAt.toISOString(),
      approvedAt: user.approvedAt?.toISOString() ?? null,
    };
  }
}
