import { IsEmail, IsIn, IsOptional, IsString } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsIn(['google', 'github'])
  provider!: 'google' | 'github';

  @IsString()
  providerId!: string;
}
