import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    UseGuards,
    Res,
    SetMetadata,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { SubscriptionGuard } from 'src/common/guards/subscription-guard';
import { Helpers } from 'src/common/utils/helper';

@Controller('categories')
@ApiTags('Categries')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard, SubscriptionGuard)
export class CategoriesController {
    constructor(private readonly categoriesService: CategoriesService) {}

    @Post()
    create(@Body() createCategoryDto: CreateCategoryDto) {
        return this.categoriesService.create(createCategoryDto);
    }

    @Get(':businessId')
    @SetMetadata('skipProfileCheck', true)
    findAll(
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Categories  fetched Successfully!',
            () => {
                return this.categoriesService.findAll(businessId);
            },
        );
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.categoriesService.findOne(+id);
    }

    @Patch(':id')
    update(
        @Param('id') id: string,
        @Body() updateCategoryDto: UpdateCategoryDto,
    ) {
        return this.categoriesService.update(+id, updateCategoryDto);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.categoriesService.remove(+id);
    }
}
