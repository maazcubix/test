import { ApiProperty } from '@nestjs/swagger';
import { OfferingDto } from './business.onboarding.dto';
import {
    IsArray,
    IsEnum,
    IsNotEmpty,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import { BusinessType } from 'src/common/enums/businessType.enum';
import { Type } from 'class-transformer';

export class BusinessOfferringsDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsEnum(BusinessType)
    businessType: BusinessType;
    @ApiProperty({
        type: [OfferingDto],
        required: false,
    })
    @ValidateIf((o) => o.businessType === BusinessType.SERVICES)
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => OfferingDto)
    services?: OfferingDto[];

    @ApiProperty({
        type: [OfferingDto],
        required: false,
    })
    @ValidateIf((o) => o.businessType === BusinessType.PRODUCTS)
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => OfferingDto)
    products?: OfferingDto[];
}
