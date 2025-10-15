import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsBoolean,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
} from 'class-validator';
import { SocialLoginType } from 'src/common/enums/socialLoginTypes.enum';

export class SocialLoginDto {
    @ApiPropertyOptional({
        description: `Allowed values for socialPlatform: ${Object.values(SocialLoginType).join(', ')}. SocialPlatform should not be anything other than the listed platforms.`,
        example: `${SocialLoginType.GMAIL}`,
    })
    @IsEnum(SocialLoginType, {
        message: 'Invalid Social Platform detected',
    })
    @IsNotEmpty({
        message: 'Social Platform is required',
    })
    socialPlatform: SocialLoginType;

    @ApiPropertyOptional({
        description: 'Token Id received from the respective social platform',
    })
    @IsString({
        message: 'Token Id should be in string type',
    })
    @IsOptional({
        message: 'Token is required',
    })
    token_id: string;

    @ApiPropertyOptional({
        description:
            'Access Token received from the respective social platform',
    })
    @IsString({
        message: 'Access Token should be in string type',
    })
    @IsOptional({
        message: 'Access Token is required',
    })
    accessToken: string;

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    useAccessToken: boolean;
}
