import {
    Controller,
    Delete,
    Get,
    Param,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { TitlesService } from './titles.service';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { Helpers } from 'src/common/utils/helper';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { isValidObjectId } from 'mongoose';
import { GetTitlesQueryDto } from './dtos/get.titles.query.dto';
import { SubscriptionController } from 'src/subscription/subscription.controller';

@Controller('titles')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard)
export class TitlesController {
    constructor(private readonly titlesService: TitlesService) {}

    @Get('/list/:businessId?')
    @ApiParam({
        name: 'businessId',
        required: false,
    })
    // @SetMetadata('skipProfileCheck', true)
    async getSubscriptions(
        @GetUser() user: JwtUser,
        @Param('businessId') businessId: string,
        @Query() query: GetTitlesQueryDto,
        @Res() response: Response,
    ) {
        const businessIdSafe =
            businessId && isValidObjectId(businessId) ? businessId : undefined;
        Helpers.httpReqHandler(
            response,
            'Keyword titles Fetched Successfully',
            () => {
                return this.titlesService.getTitles(
                    businessIdSafe,
                    user,
                    query,
                );
            },
        );
    }

    @Get('/blog/:titleId')
    async getBlogById(
        @GetUser() user: JwtUser,
        @Param('titleId') titleId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Keyword titles Fetched Successfully',
            () => {
                return this.titlesService.getBlogByTitleId(titleId, user);
            },
        );
    }

    @Delete('/blog/:blogId/source/:sourceId')
    async removeSourceFromBlog(
        @Param('blogId') blogId: string,
        @Param('sourceId') sourceId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(response, 'Source removed successfully', () => {
            return this.titlesService.removeSourceFromBlog(blogId, sourceId);
        });
    }
}
