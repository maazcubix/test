import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';
import { ImageThemeSelection } from 'src/common/enums/blogGeneralSetting.enum';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';

export class BlogsQueryDto {
    @ApiProperty({ default: BlogPublishStatus.UPCOMING })
    @IsNotEmpty()
    @IsEnum(BlogPublishStatus)
    status: BlogPublishStatus;
}

export class BlogsImagesQueryDto {
    @ApiProperty({ default: ImageThemeSelection.PEXELS })
    @IsNotEmpty()
    @IsString()
    @IsEnum(ImageThemeSelection)
    type: ImageThemeSelection;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    search: string;
}

export class AIBlogImageQueryDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    prompt: string;
}
