import { Injectable } from '@nestjs/common';
import { PassportSerializer } from '@nestjs/passport';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/users.schema';

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private readonly usersService: UsersService) {
    super();
  }

  serializeUser(
    user: UserDocument,
    done: (err: Error | null, id?: string) => void,
  ): void {
    done(null, user._id.toString());
  }

  async deserializeUser(
    id: string,
    done: (err: Error | null, user?: UserDocument | null) => void,
  ): Promise<void> {
    try {
      const user = await this.usersService.findById(id);
      done(null, user);
    } catch (error) {
      done(error as Error, null);
    }
  }
}
