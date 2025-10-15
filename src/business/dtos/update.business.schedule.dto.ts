import { PartialType } from '@nestjs/swagger';
import { BlogScheduleDto } from './business.schedule.dto';

export class UpdateBlogScheduleDto extends PartialType(BlogScheduleDto) {}
