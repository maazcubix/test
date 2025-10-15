import {
    IsArray,
    IsBoolean,
    IsEmail,
    IsEnum,
    IsNotEmpty,
    IsObject,
    IsOptional,
    IsString,
    IsUrl,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BusinessType } from 'src/common/enums/businessType.enum';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Types } from 'mongoose';
import {
    BlogPublishingPreference,
    WordpressPostDefaultStatus,
} from 'src/common/enums/blogGeneralSetting.enum';
export class WordpressDto {
    // @ApiPropertyOptional({
    //     description: 'The WordPress site URL',
    //     example: 'https://yourwordpresssite.com',
    // })
    // @IsString()
    // @IsOptional()
    // url: string;

    // @ApiPropertyOptional({
    //     description: 'API key for the WordPress site',
    //     example: 'your-api-key',
    // })
    // @IsString()
    // @IsOptional()
    // apiKey: string;

    @ApiProperty({
        description: 'Wordpress Username',
        example: 'your word press username',
    })
    @IsString()
    @IsNotEmpty()
    wordpressUsername: string;

    @ApiProperty({
        description: 'Wordpress Application password',
        example: 'your word press application password',
    })
    @IsString()
    @IsNotEmpty()
    wordpressAppPass: string;

    @IsString()
    @IsNotEmpty()
    @IsUrl()
    @ApiProperty({
        description: 'Website site URL',
        example: 'https://yourbusinesssite.com',
    })
    @IsNotEmpty()
    websiteUrl: string;

    // @ApiProperty({
    //     default: WordpressPostDefaultStatus.DRAFT,
    //     description: 'Default Wordpress status for your blog posts',
    // })
    // @IsEnum(WordpressPostDefaultStatus)
    // @IsNotEmpty()
    // blogPostDefaultStatus: WordpressPostDefaultStatus;
}

export class StrapiDto {
    @ApiProperty({
        description: 'Strapi base URL',
        example: 'https://cms.yoursite.com',
    })
    @IsString()
    @IsNotEmpty()
    url: string;

    @ApiProperty({
        description: 'Strapi API Token',
        example: 'your-strapi-api-token',
    })
    @IsString()
    @IsNotEmpty()
    apiToken: string;
}
export class OfferingDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    link?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    metaImage?: string;
}
class CountryDto {
    @ApiProperty({
        description: 'The full name of the country',
        example: 'Pakistan',
    })
    @IsString()
    @IsNotEmpty()
    name: string;
    @ApiPropertyOptional({
        description: '_id of the country if exists',
    })
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    iso2: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    flag: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    _id: string;
}

class CityDto {
    @ApiPropertyOptional({
        description: 'City name',
        example: 'Karachi',
    })
    @IsString()
    @IsOptional()
    name: string;

    @ApiPropertyOptional({
        description: '_id of the city if exists',
    })
    @IsString()
    @IsOptional()
    _id: string;
}
class StateDto {
    @ApiPropertyOptional({
        description: 'State of specific country',
        example: 'Sindh',
    })
    @IsString()
    @IsOptional()
    name: string;

    @ApiPropertyOptional({
        description: '_id of the state if exists',
    })
    @IsString()
    @IsOptional()
    _id: string;
}

export class OfferingsDto {
    @ApiProperty({ type: OfferingDto, isArray: true })
    @IsNotEmpty()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => OfferingDto)
    offerings: OfferingDto[];
}

export class CreateBusinessDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    brandName: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsEmail()
    businessEmail?: string;

    @ApiProperty()
    @IsString()
    @IsUrl()
    businessWebsiteUrl: string;

    // @ApiPropertyOptional({ type: WordpressDto, nullable: true })
    // @IsOptional()
    // @ValidateNested()
    // @Type(() => WordpressDto)
    // wordpress: WordpressDto | null;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    industry: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    postalCode: string;

    @ApiProperty({ type: CountryDto })
    @ValidateNested()
    @Type(() => CountryDto)
    @IsNotEmpty()
    country: CountryDto;

    @ApiPropertyOptional({ type: CityDto })
    @IsOptional()
    // @ValidateNested()
    @Type(() => CityDto)
    city: CityDto;

    @ApiPropertyOptional({ type: StateDto })
    @IsOptional()
    // @ValidateNested()
    @Type(() => StateDto)
    state: StateDto;

    @ApiProperty()
    @IsOptional()
    @IsString()
    timeZone: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    language: string;

    @ApiProperty({
        type: Boolean,
        default: null,
        nullable: true,
    })
    @IsNotEmpty()
    @IsBoolean()
    isOnline: boolean | null;

    @ApiProperty()
    @IsNotEmpty()
    @IsEnum(BusinessType)
    businessType: BusinessType;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    address: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    phoneNumber?: string;
}
