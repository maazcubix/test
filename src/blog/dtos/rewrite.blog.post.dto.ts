//dto for rewriting a blog post that takes the blogId of the blog to be rewritten
import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class RewriteBlogPostDto {
    @ApiProperty({
        description: 'The ID of the blog post to be rewritten',
        example: '60c72b2f9b1d8a3f4c8e4e5f',
    })
    @IsString()
    @IsNotEmpty()
    blogId: string;

    
}
