import { IsNumber, IsString } from 'class-validator';

export class UpdateLocationDto {
  @IsString()
  city!: string;

  @IsNumber()
  lat!: number;

  @IsNumber()
  lon!: number;
}
