import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    MinLength,
} from 'class-validator';

export class SignUpDto {
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    firstName: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    lastName: string;

    // @ApiPropertyOptional()
    // @IsString()
    // @IsOptional()
    // country: string;

    @ApiProperty()
    @Transform(({ value }) => (value as string).toLowerCase())
    @IsEmail({}, { message: 'Invalid Email or Password' })
    email: string;

    @ApiProperty()
    @IsString()
    @MinLength(8)
    password: string;
}
