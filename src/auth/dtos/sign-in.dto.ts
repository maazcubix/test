import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class SignInDto {
    @ApiProperty()
    @Transform(({ value }) => (value as string).toLowerCase())
    @IsEmail({}, { message: 'Invalid Email or Password' })
    email: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    password: string;
}
