import { Module } from '@nestjs/common';
import { BlogController } from './blog.controller';
import { BlogService } from './blog.services';
import { UsersModule } from 'src/users/users.module';
import { AuthorsModule } from 'src/authors/authors.module';
import { OpenAIModule } from 'src/openai/openai.module';


@Module({
    imports: [UsersModule,AuthorsModule, OpenAIModule],
    controllers: [BlogController],
    providers: [BlogService],
    exports: [BlogService],
})
export class BlogModule {}
