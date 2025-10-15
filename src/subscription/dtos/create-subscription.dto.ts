import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString } from 'class-validator';

export class CreateSubscriptionDto {
    @ApiProperty({})
    @IsNotEmpty()
    @IsString()
    planId: string;

    @ApiProperty({})
    @IsNotEmpty()
    @IsBoolean()
    isAutoRenew: boolean;
}
