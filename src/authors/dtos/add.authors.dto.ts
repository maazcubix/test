import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsArray,
    IsBoolean,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    ValidateIf,
    ValidateNested,
} from 'class-validator';

export class AddAuthorsDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    email: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    password: string;

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    isDefault: boolean;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    style: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    authorName: string;
}

export class UpdateAuthorsDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    style: string;

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    isDefault: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    authorName: string;
}
