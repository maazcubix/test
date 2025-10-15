import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsEnum,
    IsNotEmpty,
    IsString,
    Matches,
    ValidateNested,
} from 'class-validator';
import { ScheduleTimeRegex } from '../utils';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ScheduleDayEnum } from 'src/common/enums/scheduleDay.enum';

class ScheduleDto {
    @ApiProperty({})
    @IsNotEmpty()
    @IsEnum(ScheduleDayEnum)
    day: ScheduleDayEnum;

    @ApiProperty({ example: ['09:00', '15:00'] })
    @IsNotEmpty()
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(5)
    @IsString({ each: true })
    @Matches(ScheduleTimeRegex, {
        message: 'Invalid time format, expected HH:MM',
        each: true,
    })
    times: string[];
}

export class BlogScheduleDto {
    @ApiProperty({ type: ScheduleDto, isArray: true })
    @IsNotEmpty()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ScheduleDto)
    @ArrayMinSize(1)
    @ArrayMaxSize(7)
    schedule: ScheduleDto[];
}
