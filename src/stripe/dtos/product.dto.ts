import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';
import Stripe from 'stripe';

export class CreateProductDto {
    @ApiProperty({})
    @IsNotEmpty()
    @IsString()
    name: string;

    // @ApiProperty({})
    // @IsNotEmpty()
    // @IsString()
    // description: string;

    @ApiProperty({
        minimum: 1,
    })
    @IsNotEmpty()
    @IsNumber()
    @Min(1)
    unitAmount: number;

    @ApiProperty({
        example: 'month',
    })
    @IsNotEmpty()
    interval: Stripe.PriceCreateParams.Recurring.Interval;
}
