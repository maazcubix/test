import { Module } from '@nestjs/common';
import { BusinessController } from './business.controller';
import { BusinessService } from './business.service';
import { UsersModule } from 'src/users/users.module';
import { KeywordsService } from 'src/keywords/keywords.service';
import { AuthorsService } from 'src/authors/authors.service';
import { SchedularModule } from 'src/schedular/schedular.module';
import { BlogModule } from 'src/blog/blog.module';
import { CategoriesService } from 'src/categories/categories.service';

@Module({
    imports: [UsersModule, SchedularModule, BlogModule],
    controllers: [BusinessController],
    providers: [
        BusinessService,
        KeywordsService,
        AuthorsService,
        CategoriesService,
    ],
    exports: [BusinessModule],
})
export class BusinessModule {}
