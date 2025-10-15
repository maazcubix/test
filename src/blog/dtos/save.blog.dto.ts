import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsArray,
    IsBoolean,
    IsDate,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUrl,
    MaxLength,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import { BlogSourceType } from 'src/common/enums/blogSourceType.enum';
import { BlogSourceDto } from './add.blog.post.dto';

export class ContentImageDto {
    @ApiProperty()
    @IsString()
    url: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty()
    @IsString()
    referenceFrom: string;

    @ApiProperty()
    @IsString()
    referenceUrl: string;

    @ApiProperty()
    @IsString()
    slug: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    title?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    alt?: string;
}
export class SaveBlogDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    @MaxLength(200)
    title: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    id?: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    keyword: string;

    // @ApiPropertyOptional({ type: [BlogSourceDto] })
    // @IsOptional()
    // @IsArray()
    // @ValidateNested({ each: true })
    // @Type(() => BlogSourceDto)
    // sources?: BlogSourceDto[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    contentHtml?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ type: [ContentImageDto] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ContentImageDto)
    contentImages?: ContentImageDto[];

    @ApiPropertyOptional({ type: [ContentImageDto] })
    @IsOptional()
    @IsString()
    featureImageUrl?: string;
}
