import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Query,
    Res,
    SetMetadata,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { KeywordsService } from './keywords.service';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { Helpers } from 'src/common/utils/helper';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { isValidObjectId } from 'mongoose';
import { GenericPaginationDto } from 'src/common/dto/generic.pagination.dto';
import { UserDocument } from 'src/users/user.schema';
import { DeleteKeywordsDto } from './dtos/delete.keywords.dto';
import { QueryTransformInterceptor } from 'src/common/utils/query.transformer';
import { AddKeywordDto } from './dtos/add-keyword.dto';
import { BlogsQueryDto } from 'src/blog/dtos/blogs-query.dto';
import { SubscriptionGuard } from 'src/common/guards/subscription-guard';
@ApiTags('Keywords')
@ApiBearerAuth('accessToken')
@Controller('keywords')
    @UseGuards(JwtAuthGuard,SubscriptionGuard)

export class KeywordsController {
    constructor(private keywordService: KeywordsService) { }
    @Get('/:businessId')
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async getKeywords(
        @GetUser() user: JwtUser,
        @Param('businessId') businessId: string,
        @Query() query: GenericPaginationDto,
        @Res() response: Response,
    ) {
        // const businessIdSafe =
        //     businessId && isValidObjectId(businessId) ? businessId : undefined;
        await Helpers.httpReqHandler(
            response,
            'Keywords Fetched Successfully!',
            () => this.keywordService.listKeywords(businessId, user, query),
        );
    }

    @Post(':businessId/add')
    @ApiOperation({ summary: 'Add a new keyword to business' })
    @ApiParam({ name: 'businessId', required: true })
    @ApiResponse({ status: 201, description: 'Keyword added successfully' })
    @ApiResponse({ status: 400, description: 'Bad Request' })
    @ApiResponse({ status: 404, description: 'Business not found' })
    @UseGuards(JwtAuthGuard)
    async addKeyword(
        @Param('businessId') businessId: string,
        @Body() dto: AddKeywordDto,
        @GetUser() user: UserDocument,
        @Res() response: Response
    ) {
        await Helpers.httpReqHandler(
            response,
            'Keyword Added Successfully!',
            () => this.keywordService.addKeyword(businessId, dto, user),
        );
    }

    @Delete('/:businessId/:keywordId')
    @ApiOperation({ summary: 'Delete a keyword from business' })
    @ApiResponse({ status: 200, description: 'Keyword deleted successfully' })
    @ApiResponse({ status: 404, description: 'Business or keyword not found' })
    @ApiResponse({ status: 403, description: 'Forbidden' })
    // @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @ApiParam({
        name: 'keywordId',
        required: true,
    })
    @UseGuards(JwtAuthGuard)
    async deleteKeyword(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Param('keywordId') keywordId: string,
        @Res() response: Response,
    ) {
        // const businessIdSafe =
        //     businessId && isValidObjectId(businessId) ? businessId : undefined;
        await Helpers.httpReqHandler(
            response,
            'Keyword Deleted Successfully!',
            () =>
                this.keywordService.deleteKeyword(businessId, keywordId, user),
        );
    }

    @Delete('/:businessId')
    @ApiOperation({ summary: 'Delete multiple keywords from business' })
    @ApiParam({ name: 'businessId', required: true })
    @ApiResponse({ status: 200, description: 'Keywords deleted successfully' })
    @ApiResponse({ status: 400, description: 'Bad Request' })
    @ApiResponse({ status: 404, description: 'Business not found' })
    @UseGuards(JwtAuthGuard)
    async deleteKeywords(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Body() body: DeleteKeywordsDto,
        @Res() response: Response,
    ) {
        // const businessIdSafe =
        //     businessId && isValidObjectId(businessId) ? businessId : undefined;
        await Helpers.httpReqHandler(
            response,
            'Keywords Deleted Successfully!',
            () =>
                this.keywordService.deleteManyKeywords(businessId, body, user),
        );
    }
}
