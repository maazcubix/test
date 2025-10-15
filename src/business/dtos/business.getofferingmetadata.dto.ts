import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class GetOfferingMetadataDto {
    @ApiProperty({ description: 'Link to the offering metadata' })
    @IsNotEmpty()
    link: string;
}
