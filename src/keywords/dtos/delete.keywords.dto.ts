import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
    IsArray,
    IsNotEmpty,
    IsString,
} from 'class-validator';

export class DeleteKeywordsDto {
    @ApiProperty({
        description: 'Array of keyword IDs to delete',
        example: ['60f1b2c3d4e5f6789abcdef0', '60f1b2c3d4e5f6789abcdef1'],
        type: [String]
    })
    @IsArray({ message: 'keywordIds must be an array' })
    @IsNotEmpty({ message: 'keywordIds array cannot be empty' })
    @IsString({ each: true, message: 'Each keywordId must be a string' })
    @Transform(({ value }) => {
     
        return Array.isArray(value) ? value.map(id => String(id)) : value;
    })
    keywordIds: string[];
}
