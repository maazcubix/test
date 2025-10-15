import { PartialType } from '@nestjs/swagger';
import { CreateBlogDto } from './add.blog.post.dto';

export class UpdateBlogPostDto extends PartialType(CreateBlogDto) {}
