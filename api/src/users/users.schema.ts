import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type OAuthProvider = 'google' | 'github';
export type UserRole = 'user' | 'admin';
export type UserStatus = 'pending' | 'approved' | 'rejected';

@Schema({ _id: false })
export class UserLocation {
  @Prop({ required: true })
  city!: string;

  @Prop({ required: true })
  lat!: number;

  @Prop({ required: true })
  lon!: number;
}

export const UserLocationSchema = SchemaFactory.createForClass(UserLocation);

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true })
  email!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true, default: '' })
  avatarUrl!: string;

  @Prop({ required: true, enum: ['google', 'github'] })
  provider!: OAuthProvider;

  @Prop({ required: true })
  providerId!: string;

  @Prop({ required: true, enum: ['user', 'admin'], default: 'user' })
  role!: UserRole;

  @Prop({
    required: true,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  })
  status!: UserStatus;

  @Prop({ type: String, default: null })
  telegramChatId!: string | null;

  @Prop({ type: String, default: null })
  telegramUsername!: string | null;

  @Prop({ type: UserLocationSchema, default: null })
  location!: UserLocation | null;

  @Prop({ required: true, default: () => new Date() })
  requestedAt!: Date;

  @Prop({ type: Date, default: null })
  approvedAt!: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  approvedBy!: Types.ObjectId | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export type UserDocument = User & Document;

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ provider: 1, providerId: 1 }, { unique: true });
