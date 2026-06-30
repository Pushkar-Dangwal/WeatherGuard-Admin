import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AlertType =
  | 'daily_forecast'
  | 'severe_warning'
  | 'approval_notice'
  | 'manual_current_weather';
export type AlertLogStatus = 'sent' | 'failed';

@Schema({ _id: false })
export class AlertPayload {
  @Prop()
  temperature?: number;

  @Prop()
  condition?: string;

  @Prop()
  windSpeed?: number;

  @Prop()
  message?: string;
}

export const AlertPayloadSchema = SchemaFactory.createForClass(AlertPayload);

@Schema({ collection: 'alert_logs' })
export class AlertLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  telegramChatId!: string;

  @Prop({
    required: true,
    enum: [
      'daily_forecast',
      'severe_warning',
      'approval_notice',
      'manual_current_weather',
    ],
  })
  alertType!: AlertType;

  @Prop({ type: AlertPayloadSchema, default: {} })
  payload!: AlertPayload;

  @Prop({ required: true, default: () => new Date() })
  sentAt!: Date;

  @Prop({ required: true, enum: ['sent', 'failed'] })
  status!: AlertLogStatus;

  @Prop({ type: String, default: null })
  errorMessage!: string | null;
}

export type AlertLogDocument = AlertLog & Document;

export const AlertLogSchema = SchemaFactory.createForClass(AlertLog);

AlertLogSchema.index({ userId: 1, sentAt: -1 });
