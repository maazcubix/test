import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsEnum,
    IsNotEmpty,
    IsOptional,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BlogProvider } from 'src/common/enums/BlogProvider.enum';
import { StrapiDto, WordpressDto } from './business.onboarding.dto';

export class BlogIntegrationDto {
    @ApiProperty({
        description: 'The blog provider type',
        enum: BlogProvider,
        example: BlogProvider.WORDPRESS,
    })
    @IsEnum(BlogProvider)
    @IsNotEmpty()
    provider: BlogProvider;

    @ApiPropertyOptional({
        description:
            'WordPress configuration (required if provider is WordPress)',
        type: () => WordpressDto,
    })
    @ValidateNested()
    @Type(() => WordpressDto)
    @IsOptional()
    wordpress?: WordpressDto;

    @ApiPropertyOptional({
        description: 'Strapi configuration (required if provider is Strapi)',
        type: () => StrapiDto,
    })
    @ValidateNested()
    @Type(() => StrapiDto)
    @IsOptional()
    strapi?: StrapiDto;
}
