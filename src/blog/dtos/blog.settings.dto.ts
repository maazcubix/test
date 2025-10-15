import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional } from 'class-validator';
import {
    BlogPublishingPreference,
    ImageThemeSelection,
    WordpressPostDefaultStatus,
} from 'src/common/enums/blogGeneralSetting.enum';
import { BlogTypes } from 'src/common/enums/blogTypes.enum';

export class BlogSettingsDto {
    @ApiPropertyOptional({ default: BlogPublishingPreference.AUTO })
    @IsOptional()
    @IsEnum(BlogPublishingPreference)
    blogPublishingPreference: BlogPublishingPreference;

    @ApiPropertyOptional({ default: BlogTypes.Random })
    @IsOptional()
    @IsEnum(BlogTypes)
    blogType: BlogTypes;

    @ApiPropertyOptional({ default: ImageThemeSelection.UNSPLASH })
    @IsOptional()
    @IsEnum(ImageThemeSelection)
    blogImagesTheme: ImageThemeSelection;

    @ApiPropertyOptional({
        default: WordpressPostDefaultStatus.DRAFT,
        description: 'Default Wordpress status for your blog posts',
    })
    @IsEnum(WordpressPostDefaultStatus)
    blogPostDefaultStatus: WordpressPostDefaultStatus;
}
