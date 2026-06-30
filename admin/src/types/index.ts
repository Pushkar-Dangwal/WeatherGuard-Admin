export type OAuthProvider = 'google' | 'github';
export type UserRole = 'user' | 'admin';
export type UserStatus = 'pending' | 'approved' | 'rejected';
export type AlertType =
  | 'daily_forecast'
  | 'severe_warning'
  | 'approval_notice'
  | 'manual_current_weather';
export type AlertLogStatus = 'sent' | 'failed';

export interface UserLocation {
  city: string;
  lat: number;
  lon: number;
}

export interface User {
  _id: string;
  email: string;
  name: string;
  avatarUrl: string;
  provider: OAuthProvider;
  role: UserRole;
  status: UserStatus;
  telegramChatId: string | null;
  telegramUsername?: string | null;
  location: UserLocation | null;
  requestedAt: string;
  approvedAt: string | null;
}

export interface AlertLog {
  _id: string;
  userId: string;
  telegramChatId: string;
  alertType: AlertType;
  payload: Record<string, unknown>;
  sentAt: string;
  status: AlertLogStatus;
  errorMessage: string | null;
}

export interface WeatherData {
  city: string;
  temperature: number;
  condition: string;
  windSpeed: number;
  description: string;
  conditionCode: number;
}

export interface AlertSchedule {
  cronExpression: string;
  timeLabel: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
