// src/business/dtos/get-titles-query.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsMongoId, IsNumber, IsOptional, Min } from 'class-validator';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';

export class GetTitlesQueryDto {
    @ApiPropertyOptional({
        enum: BlogPublishStatus,
        description: 'Publish status filter',
        default: BlogPublishStatus.UPCOMING,
    })
    @IsOptional()
    @IsEnum(BlogPublishStatus)
    status?: BlogPublishStatus;

    @ApiPropertyOptional({ description: 'Pagination limit', default: 10 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    limit?: number = 10;

    @ApiPropertyOptional({ description: 'Page Number', default: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    page?: number = 1;
}
