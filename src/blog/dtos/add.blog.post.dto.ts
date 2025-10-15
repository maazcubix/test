import {
    IsArray,
    IsBoolean,
    IsDate,
    IsDateString,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUrl,
    MaxLength,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BlogTypes } from 'src/common/enums/blogTypes.enum';
import { BlogTitleCreationType } from 'src/common/enums/blogTitleCreationType.enum';
import { BlogSourceType } from 'src/common/enums/blogSourceType.enum';
import { BlogUrlSourceType } from 'src/common/enums/blogSourceUrlType.enum';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class BlogSourceDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    url: string;

    @ApiProperty()
    @IsEnum(BlogSourceType)
    sourceType: BlogSourceType;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    metaTitle: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    metaDescription: string;

    @ApiProperty()
    @IsString()
    @IsOptional()
    metaImage: string;
}

export class CreateBlogDto {
    @ApiProperty({ default: BlogTypes.Standard })
    @IsEnum(BlogTypes)
    type: BlogTypes; //optional

    @ApiPropertyOptional({
        type: Boolean,
        default: null,
        nullable: true,
    })
    @IsOptional()
    @IsBoolean()
    isSaveAsDraft: boolean | null;

    @ApiPropertyOptional()
    @IsOptional()
    @ValidateIf((e) => e.isSavedAsDraft === false)
    @Type(() => Date)
    @IsDate({
        message: 'scheduleAt must be a valid date when not saved as draft',
    })
    scheduleAt?: Date;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    @MaxLength(200)
    title: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    keyword: string;

    @ApiPropertyOptional({ type: [BlogSourceDto] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BlogSourceDto)
    sources?: BlogSourceDto[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    websiteUrl: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    additionalContext?: string;

    // contentHtml optional

    @IsNotEmpty()
    @IsString()
    authorId: string; //optional

    @ApiPropertyOptional()
    @IsNotEmpty()
    categories: Types.ObjectId[];
}
