import {
    Body,
    Controller,
    Get,
    Param,
    Patch,
    Post,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { Helpers } from 'src/common/utils/helper';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { BlogService } from './blog.services';
import { ApiKeyGuard } from 'src/common/guards/api-key-guard';
import { CreateBlogDto } from './dtos/add.blog.post.dto';
import { UserDocument } from 'src/users/user.schema';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';
import { BlogSettingsDto } from './dtos/blog.settings.dto';
import {
    AIBlogImageQueryDto,
    BlogsImagesQueryDto,
} from './dtos/blogs-query.dto';
import { BlogContentUpdateDto } from './dtos/blog.content.update.dto';
import { ChangeBlogDto, PublishEarlyBlogDto } from './dtos/change.blog.dto';
import { RewriteBlogPostDto } from './dtos/rewrite.blog.post.dto';
import { SaveBlogDto } from './dtos/save.blog.dto';
import { SubscriptionGuard } from 'src/common/guards/subscription-guard';

@Controller('blog')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard,SubscriptionGuard) // applies to all routes in this controller

export class BlogController {
    constructor(private readonly blogService: BlogService) {}
    @Post('/transform-content')
    @UseGuards(JwtAuthGuard)
    async transformBlogContent(
        @Body() dto: BlogContentUpdateDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Content has been updated Successfully',
            () => {
                return this.blogService.transformBlogContent(dto);
            },
        );
    }
    @Post('/generate-ai-images')
    @UseGuards(JwtAuthGuard)
    async getAIImage(
        @Body() dto: AIBlogImageQueryDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'AI Image has been generated Successfully',
            () => {
                return this.blogService.generateAiBlogImage(dto);
            },
        );
    }
    @Post('/draft')
    @UseGuards(JwtAuthGuard)
    async addDraftPost(
        @GetUser() user: UserDocument,
        @Body() dto: CreateBlogDto,
        @Res() response: Response,
    ) {
        // //('user', user);
        Helpers.httpReqHandler(
            response,
            'The blog is currently being processed. Please check back shortly to view the generated content. ',
            () => {
                return this.blogService.addManualBlogPost(user, dto);
            },
        );
    }

    @Post('/publish-early')
    @UseGuards(JwtAuthGuard)
    async publishBlogEarly(
        @GetUser() user: UserDocument,
        @Body() dto: PublishEarlyBlogDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'The blog is currently being processed. Please check back shortly to view the updated status ',
            () => {
                return this.blogService.publishEarlyBlogPost(dto.blogId, user);
            },
        );
    }

    @Post('change-content-status')
    async changeBlogContentStatus(
        @GetUser() user: UserDocument,
        @Body() dto: ChangeBlogDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Blog content status has been changed successfully!',
            () => {
                return this.blogService.changeBlogContentStatus(dto, user);
            },
        );
    }
    @Post('/rewrite')
    @UseGuards(JwtAuthGuard)
    async reWriteBlogPost(
        @GetUser() user: UserDocument,
        @Body() dto: RewriteBlogPostDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'The blog is currently being processed. Please check back shortly to view the generated content. ',
            () => {
                return this.blogService.rewriteBlogPost(dto.blogId, user);
            },
        );
    }

    // @Post('/rewrite/:blogId')
    // @UseGuards(JwtAuthGuard)
    // async reWriteBlogPost(
    //     @GetUser() user: UserDocument,
    //     @Param('blogId')
    //     blogId: string,
    //     @Body() dto: CreateBlogDto,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'The blog is currently being processed. Please check back shortly to view the generated content. ',
    //         () => {
    //             return this.blogService.reWriteBlogPost(blogId, user, dto);
    //         },
    //     );
    // }

    @Patch('/publish/:blogId')
    @UseGuards(JwtAuthGuard)
    async publishBlog(
        @GetUser() user: UserDocument,
        @Param('blogId') blogId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'The blog is currently being processed. Please check back shortly to view the updated status ',
            () => {
                return this.blogService.publishBlogPost(blogId, user);
            },
        );
    }

    @Patch('/approve/:blogId')
    @UseGuards(JwtAuthGuard)
    async approveBlogPost(
        @GetUser() user: UserDocument,
        @Param('blogId') blogId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(response, 'Blog Approved Successfully', () => {
            return this.blogService.approveBlogPost(blogId, user);
        });
    }

    @Patch('/:blogId')
    @UseGuards(JwtAuthGuard)
    async updateBlogPost(
        @GetUser() user: UserDocument,
        @Param('blogId') blogId: string,
        @Body() dto: CreateBlogDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Blog Content has been updated successfully!',
            () => {
                return this.blogService.updateBlogPost(blogId, user, dto);
            },
        );
    }

    @Patch('/settings/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @UseGuards(JwtAuthGuard)
    async updateBlogType(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Body() dto: BlogSettingsDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Blog Settings has been updated successfully!',
            () => {
                return this.blogService.addBlogSettings(businessId, dto, user);
            },
        );
    }

    @Get('/settings/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @UseGuards(JwtAuthGuard)
    async getBlogSettings(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Blog Settings fetched successfully!',
            () => {
                return this.blogService.getBlogSettings(businessId, user);
            },
        );
    }

    // @Patch('/update-status/:id')
    // @UseGuards(ApiKeyGuard)
    // async updateBlogStatus(
    //     @Param('id') id: string,
    //     @Body() body: { publishStatus: BlogPublishStatus },
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Blog Status has been updated successfully!',
    //         () => {
    //             return this.blogService.updateBlogStatus(
    //                 id,
    //                 body.publishStatus,
    //             );
    //         },
    //     );
    // }

    @Patch('/update-status/:id')
    @UseGuards(ApiKeyGuard)
    async updateBlogStatus(
        @Param('id') id: string,
        @Body() body: { publishStatus: BlogPublishStatus },
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Blog Status has been updated successfully!',
            () => {
                return this.blogService.updateBlogStatus(
                    id,
                    body.publishStatus,
                );
            },
        );
    }

    @Get('metadata')
    @UseGuards(JwtAuthGuard)
    async getMetadataOfUrl(
        @Query('url') url: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Metadata has been fetched Successfully!',
            () => {
                return this.blogService.getMetadataOfSourceUrl(url);
            },
        );
    }

    // @Get('/list/:businessId')
    // @UseGuards(JwtAuthGuard)
    // @SetMetadata('skipProfileCheck', true)
    // async getBlogs(
    //     @GetUser() user: JwtUser,
    //     @Param('businessId') businessId: string,
    //     @Query() query: BlogsQueryDto,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(response, 'Blogs Fetched Successfully', () => {
    //         return this.blogService.getBlogs(businessId, user, query);
    //     });
    // }

    // @Get('/blog/:id')
    // @UseGuards(JwtAuthGuard)
    // async getBlogById(
    //     @GetUser() user: JwtUser,
    //     @Param('id') id: string,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Blog Details Fetched Successfully',
    //         () => {
    //             return this.blogService.getBlogById(id, user);
    //         },
    //     );
    // }
    @Get('list')
    @UseGuards(ApiKeyGuard)
    async getBlogsList(@Res() response: Response) {
        Helpers.httpReqHandler(response, 'Blogs Fetched Successfully', () => {
            return this.blogService.fetchBlogs();
        });
    }

    @Get('/generate-images')
    @UseGuards(JwtAuthGuard)
    async generateImages(
        @Query() dto: BlogsImagesQueryDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Images Fetched Successfully',
            async () => {
                const result = await this.blogService.generateBlogImages(dto);
                // Always return a value (never undefined/null)
                if (!result || !result.imageUrl) {
                    return [];
                }
                return result.imageUrl;
            },
        );
    }

    @Post('/save')
    @UseGuards(JwtAuthGuard)
    async saveBlog(
        @GetUser() user: UserDocument,
        @Body() dto: SaveBlogDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Blog has been saved successfully!',
            () => {
                return this.blogService.saveBlog(dto, user);
            },
        );
    }
}
