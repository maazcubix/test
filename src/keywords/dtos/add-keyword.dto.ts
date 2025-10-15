import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class AddKeywordDto {
  
    @ApiProperty({
        description: 'The keyword to add',
        example: 'wedding cakes new york',
        maxLength: 30
    })
    @IsString()
    @IsNotEmpty()
    @MaxLength(30, { message: 'Keyword must not exceed 30 characters' })
    @Transform(({value})=> value?.trim())
    keyword: string;
}
