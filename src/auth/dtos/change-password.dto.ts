import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, MinLength, IsString } from 'class-validator';

export class ChangePasswordDto {
    @ApiProperty()
    @IsString()
    @MinLength(8)
    @IsNotEmpty()
    oldPassword: string;

    @ApiProperty()
    @IsString()
    @MinLength(8)
    @IsNotEmpty()
    newPassword: string;
}
