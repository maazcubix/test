import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { AuthorsService } from 'src/authors/authors.service';
import { AuthorsModule } from 'src/authors/authors.module';

@Module({
    controllers: [CategoriesController],
    providers: [CategoriesService, AuthorsService],
    imports: [AuthorsModule],
})
export class CategoriesModule {}
