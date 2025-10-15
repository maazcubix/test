import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';

export class VerifyDto {
    @ApiProperty()
    @IsString()
    token: string;
}
