import { IsIn } from 'class-validator';
import type { UserRole } from '../../users/users.schema';

export class UpdateUserRoleDto {
  @IsIn(['user', 'admin'])
  role!: UserRole;
}
