export interface UserApprovedEvent {
  userId: string;
  telegramChatId: string | null;
}

export interface UserRejectedEvent {
  userId: string;
}
