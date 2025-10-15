import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    ValidateIf,
} from 'class-validator';
import { BlogTextTransformationAction } from 'src/common/enums/blogTextTransformation.enum';

export class BlogContentUpdateDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    @IsEnum(BlogTextTransformationAction)
    action: BlogTextTransformationAction;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    @ValidateIf((e) => e.action === BlogTextTransformationAction.CUSTOM)
    customInput: string;

    @ApiProperty()
    @IsOptional()
    @IsString()
    text: string;
}
