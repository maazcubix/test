import {
    BadRequestException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { Types } from 'mongoose';
import {
    AIBlogImageQueryDto,
    BlogsImagesQueryDto,
} from './dtos/blogs-query.dto';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';
import { CreateBlogDto } from './dtos/add.blog.post.dto';
import {
    GenerateBlogContentJobData,
    GenerateBlogImagesData,
    PublishBlogJobData,
    TransformBlogContentData,
} from 'src/queue/types/queue-data.types';
import { QueueUtil } from 'src/queue/queue-utils.service';
import { JOB_NAMES, QUEUE_NAMES } from 'src/queue/constants/queue.constants';
import { UserDocument } from 'src/users/user.schema';
import { BlogTitleCreationType } from 'src/common/enums/blogTitleCreationType.enum';
import * as urlMetadata from 'url-metadata';
import slugify from 'slugify';
import { BlogSettingsDto } from './dtos/blog.settings.dto';
import { UsersService } from 'src/users/users.service';
import { BlogTypes } from 'src/common/enums/blogTypes.enum';
import {
    BlogPublishingPreference,
    ImageThemeSelection,
} from 'src/common/enums/blogGeneralSetting.enum';
import { BlogContentStatus } from 'src/common/enums/blogContentStatus.enum';
import { QueueService } from 'src/queue/queue.service';
import { BlogContentUpdateDto } from './dtos/blog.content.update.dto';
import { AuthorsService } from 'src/authors/authors.service';
import { ChangeBlogDto } from './dtos/change.blog.dto';
import trimPrompt from 'src/common/utils/trimPrompt';
import { BlogTextTransformationAction } from 'src/common/enums/blogTextTransformation.enum';
import { OpenAIService } from 'src/openai/openai.service';
import getImageUrlFromPrompt from 'src/common/utils/processors';
import { SaveBlogDto } from './dtos/save.blog.dto';
import { Helpers } from 'src/common/utils/helper';

@Injectable()
export class BlogService {
    constructor(
        private databaseService: DatabaseService,
        private queueUtilService: QueueUtil,
        private queueService: QueueService,
        private userService: UsersService,
        private authorService: AuthorsService,
        private openAIService: OpenAIService,
    ) {}

    async changeBlogContentStatus(dto: ChangeBlogDto, user: UserDocument) {
        const { blogId, changeStatusToScheduled } = dto;

        // Find the blog by ID
        const blog =
            await this.databaseService.repositories.blogModel.findById(blogId);
        if (!blog) {
            throw new NotFoundException('Blog not found');
        }
        console.log(
            'changeStatusToScheduled blog content status before ===>',
            blog.blogContentStatus,
        );

        // Check if the user is the owner of the blog
        const business =
            await this.databaseService.repositories.businessModel.findById(
                blog.businessId,
            );
        if (!business || business.userId.toString() !== user._id.toString()) {
            throw new BadRequestException('User is not the owner of this blog');
        }
        // If changeStatusToScheduled is true, ensure the blog is not already scheduled
        if (
            changeStatusToScheduled &&
            blog.blogContentStatus === BlogContentStatus.SCHEDULED
        ) {
            throw new BadRequestException('Blog is already scheduled');
        }

        // //('api hit ====> blogId', dto);

        // Update the blog's content status
        if (changeStatusToScheduled === true) {
            blog.blogContentStatus = BlogContentStatus.SCHEDULED;
        }
        await blog.save();
        // //(
        //     'changeStatusToScheduled blog content status after ===>',
        //     blog.blogContentStatus,
        // );
        return { ...dto };
    }

    async publishEarlyBlogPost(blogId: string, user: UserDocument) {
        // Find the blog by ID
        const blog =
            await this.databaseService.repositories.blogModel.findById(blogId);
        if (!blog) {
            throw new NotFoundException('Blog not found');
        }
        // Check if the user is the owner of the blog
        const business =
            await this.databaseService.repositories.businessModel.findById(
                blog.businessId,
            );
        if (!business || business.userId.toString() !== user._id.toString()) {
            throw new BadRequestException('User is not the owner of this blog');
        }
        // Check if the blog is already published
        if (
            blog.blogContentStatus === BlogContentStatus.PUBLISHED ||
            blog.blogContentStatus === BlogContentStatus.PUBLISHING
        ) {
            throw new BadRequestException('Blog is already published');
        }
        // Update the blog's content status to PUBLISHING
        blog.blogContentStatus = BlogContentStatus.PUBLISHING;
        await blog.save();
        // Create a job to publish the blog
        const jobData: PublishBlogJobData = {
            blogId: blog._id,
        };

        await this.queueUtilService.addJob<PublishBlogJobData>({
            queueName: QUEUE_NAMES.PUBLISH_BLOG_QUEUE,
            jobName: JOB_NAMES.PUBLISH_BLOG,
            data: jobData,
            options: {
                priority: 1,
            },
        });
        //('jobData after publish early===>', jobData);
    }

    async addManualBlogPost(user: UserDocument, dto: CreateBlogDto) {
        console.log('api hit generating blog manual =====>');
        Helpers.checkUserPayment(
            await this.databaseService.repositories.userModel.findById(
                user._id,
            ),
        );
        const { title, isSaveAsDraft, scheduleAt, authorId } = dto;
        console.log('businessID', user.businessId);
        console.log('Creating blog post with data =====>:', dto.title);
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                // _id: existingBlog?.businessId,
                userId: new Types.ObjectId(user?._id),
            });

        if (!business) {
            throw new BadRequestException(
                'User is not the owner of this business',
            );
        }
        const businessId = business._id;
        const type = isSaveAsDraft ? 'draft' : 'upcoming';

        // Check for existing blog title first
        const existingBlog =
            await this.databaseService.repositories.blogModel.findOne({
                title,
                businessId: businessId,
            });
        if (existingBlog) {
            throw new BadRequestException('Title already exists!');
        }

        console.log('existingBlog...', existingBlog);
        // Get user's business

        const authorName = await this.authorService.getAuthorById(
            authorId,
            businessId as string,
        );

        const userInfo =
            await this.databaseService.repositories.userModel.findById(
                user._id,
            );
        if (!userInfo?.subscription) {
            throw new BadRequestException('User subscription info not found');
        }

        const remainingCredits =
            userInfo.subscription.totalBlogsCredits -
            userInfo.subscription.blogCreditsUsed;

        if (remainingCredits <= 0) {
            throw new BadRequestException(
                'No remaining blog credits to create this blog!',
            );
        }

        // fetch website url from business and add it  dto
        const websiteUrl = business.websiteUrl;
        if (websiteUrl) {
            dto.websiteUrl = websiteUrl;
        }

        const businessWebsiteUrl = business.businessWebsiteUrl;

        const generatedSlug = slugify(title, { lower: true, strict: true });

        const blog = await this.databaseService.repositories.blogModel.create({
            ...dto,
            //isGeneratingBlog: true,
            publishStatus: scheduleAt
                ? BlogPublishStatus.UPCOMING
                : BlogPublishStatus.DRAFT,
            blogContentStatus: BlogContentStatus.GENERATING,
            scheduleAt: isSaveAsDraft ? null : scheduleAt,
            // scheduleAt: null,
            titleCreationType: BlogTitleCreationType.MANUAL,
            titleCreatedAt: new Date(),
            language: business.language,
            slug: generatedSlug,
            businessId: business._id,
            titleUpdatedAt: new Date(),
            authorId: authorId,
            authorName: authorName.authorName,
            businessWebsiteUrl: businessWebsiteUrl,
        });

        // //('Blog created successfully:', blog);

        const jobData: GenerateBlogContentJobData = {
            blogId: blog._id,
            authorId: new Types.ObjectId(blog.authorId),
        };

        // subtract credits
        await this.databaseService.repositories.userModel.findByIdAndUpdate(
            user._id,
            {
                $inc: {
                    'subscription.blogCreditsUsed': 1,
                },
            },
            { new: true },
        );

        await this.queueUtilService.addJob<GenerateBlogContentJobData>({
            queueName: QUEUE_NAMES.BLOG_GENERATION_QUEUE,
            jobName: JOB_NAMES.GENERATE_BLOG_CONTENT,
            data: jobData,
            options: {
                priority: 1,
            },
        });
        return type;
    }

    // async reWriteBlogPost(
    //     blogId: string,
    //     user: UserDocument,
    //     dto: CreateBlogDto,
    // ) {
    //     //('Rewriting blog post with ID====>:', blogId);
    //     const blogDoc =
    //         await this.databaseService.repositories.blogModel.findById(blogId);
    //     if (!blogDoc) throw new NotFoundException('Blog does not exist!');

    //     if (
    //         blogDoc.blogContentStatus === BlogContentStatus.PLANNED ||
    //         !blogDoc.contentHtml
    //     ) {
    //         throw new BadRequestException(
    //             'User can only rewrite the existing blog!',
    //         );
    //     }

    //     const business =
    //         await this.databaseService.repositories.businessModel.findOne({
    //             _id: blogDoc?.businessId,
    //         });

    //     if (!business || business.userId.toString() !== user?._id.toString()) {
    //         throw new BadRequestException(
    //             'User is not the owner of this business',
    //         );
    //     }

    //     const userInfo =
    //         await this.databaseService.repositories.userModel.findById(
    //             business.userId,
    //         );
    //     if (!userInfo?.subscription) {
    //         throw new BadRequestException('User subscription info not found');
    //     }

    //     const remainingCredits =
    //         userInfo.subscription.totalBlogsCredits -
    //         userInfo.subscription.blogCreditsUsed;
    //     if (remainingCredits <= 0) {
    //         throw new BadRequestException(
    //             'No remaining blog credits to rewrite this blog!',
    //         );
    //     }

    //     // Check if blog is already marked for generation
    //     const isGenerating =
    //         blogDoc.blogContentStatus == BlogContentStatus.GENERATING;

    //     // Update blog with dto and set isGeneratingBlog to true if not already
    //     const blog =
    //         await this.databaseService.repositories.blogModel.findByIdAndUpdate(
    //             { _id: blogDoc._id },
    //             {
    //                 $set: {
    //                     ...dto,
    //                     ...(isGenerating
    //                         ? {}
    //                         : {
    //                               blogContentStatus:
    //                                   BlogContentStatus.GENERATING,
    //                           }),
    //                 },
    //             },
    //             { new: true },
    //         );

    //     // Only schedule jobs if we just set isGeneratingBlog = true
    //     if (!isGenerating) {
    //         const jobData: GenerateBlogContentJobData = {
    //             blogId: blog?._id,
    //         };

    //         await this.queueUtilService.addJob<GenerateBlogContentJobData>({
    //             queueName: QUEUE_NAMES.BLOG_GENERATION_QUEUE,
    //             jobName: JOB_NAMES.GENERATE_BLOG_CONTENT,
    //             data: jobData,
    //             options: {
    //                 priority: 1,
    //             },
    //         });
    //     }
    // }

    async approveBlogPost(blogId: string, user: UserDocument) {
        const blog =
            await this.databaseService.repositories.blogModel.findById(blogId);
        if (!blog) throw new NotFoundException('Blog does not exist!');
        const business =
            await this.databaseService.repositories.businessModel.findById(
                blog?.businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'Only owner of this blog can update the status!',
            );

        if (blog.blogContentStatus !== BlogContentStatus.PENDING_FOR_APPROVAL)
            throw new BadRequestException(
                'This Blog does not require approval!',
            );
        if (!blog.scheduleAt || blog.scheduleAt < new Date())
            throw new BadRequestException(
                'Schedule date is not set or expired!',
            );
        await this.databaseService.repositories.blogModel.updateOne(
            { _id: new Types.ObjectId(blogId) },
            {
                $set: {
                    blogContentStatus: BlogContentStatus.SCHEDULED,
                },
            },
        );
    }

    async publishBlogPost(blogId: string, user: UserDocument) {
        const blog =
            await this.databaseService.repositories.blogModel.findById(blogId);
        if (!blog) throw new NotFoundException('Blog does not exist!');
        const business =
            await this.databaseService.repositories.businessModel.findById(
                blog?.businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'Only owner of this blog can update the status!',
            );
        const isPublishing =
            blog?.blogContentStatus == BlogContentStatus.PUBLISHING;

        blog.blogContentStatus = BlogContentStatus.PUBLISHING;

        await blog.save();
        // Only publish jobs if we just set isPublishing = true
        if (!isPublishing) {
            const jobData: PublishBlogJobData = {
                blogId: blog?._id,
            };

            await this.queueUtilService.addJob<PublishBlogJobData>({
                queueName: QUEUE_NAMES.PUBLISH_BLOG_QUEUE,
                jobName: JOB_NAMES.PUBLISH_BLOG,
                data: jobData,
                options: {
                    priority: 1,
                },
            });
        }
    }

    async updateBlogPost(
        blogId: string,
        user: UserDocument,
        dto: CreateBlogDto,
    ) {
        const blogDoc =
            await this.databaseService.repositories.blogModel.findById(blogId);
        if (!blogDoc) throw new NotFoundException('Scheduled Title Not Found');
        if ((dto.scheduleAt || blogDoc.scheduleAt) < new Date()) {
            throw new BadRequestException(
                'You cannot Update Expired Scheduled Blog!',
            );
        }
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                _id: blogDoc?.businessId,
            });

        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business',
            );
        }
        const blog =
            await this.databaseService.repositories.blogModel.findByIdAndUpdate(
                { _id: blogDoc._id },
                { $set: dto },
                { new: true },
            );

        return blog;
    }

    async generateBlogImages(query: BlogsImagesQueryDto) {
        //('fetching images data for blog images =============>');
        const prompt = query.search ?? '';
        const response = await getImageUrlFromPrompt(prompt, query.type, true, {
            UNSPLASH_ACCESS_KEY: process.env.UNSPLASH_ACCESS_KEY,
            PEXELS_API_KEY: process.env.PEXELS_API_KEY,
            PIXABAY_API_KEY: process.env.PIXABAY_API_KEY,
        });
        Logger.log('successfully fetched images data for blog images');
        return response;
    }

    async generateAiBlogImage(query: AIBlogImageQueryDto) {
        const { prompt } = query;
        const jobData: GenerateBlogImagesData = {
            prompt,
        };

        const job = await this.queueUtilService.addJob<GenerateBlogImagesData>({
            queueName: QUEUE_NAMES.GENERATE_BLOG_IMAGES_QUEUE,
            jobName: JOB_NAMES.GENERATE_BLOG_IMAGES,
            data: jobData,
            options: {
                priority: 1,
            },
        });

        // Wait for job result
        const result = await job.waitUntilFinished(
            this.queueService.events[QUEUE_NAMES.GENERATE_BLOG_IMAGES_QUEUE],
        );

        // //('result of queue==>', result);

        return result?.imageUrl ?? [];
    }

    async transformBlogContent(query: BlogContentUpdateDto) {
        //('Transforming blog content with query api ====>');

        const { action, text, customInput } = query;
        const jobData: TransformBlogContentData = {
            action,
            text,
            customInput: customInput ?? null,
        };
        let baseInstruction = '';
        switch (jobData.action) {
            case BlogTextTransformationAction.CUSTOM:
                baseInstruction = `${jobData.customInput}`;
                break;
            case BlogTextTransformationAction.HUMMANIZE:
                baseInstruction = `Rewrite the following HTML content to sound more human, natural, and engaging.`;
                break;
            case BlogTextTransformationAction.FIX_SPELLING_GRAMMER:
                baseInstruction = `Fix any spelling or grammar mistakes in the following text.`;
                break;
            case BlogTextTransformationAction.MAKE_SHORTER:
                baseInstruction = `Make the following content shorter, relevant and more concise.`;
                break;
            case BlogTextTransformationAction.MAKE_LONGER:
                baseInstruction = `Expand the following HTML content and make it more detailed. Maintain the HTML structure and tags.`;
                break;
            default:
                baseInstruction = `Process the following HTML content according to the action: ${jobData.action}. Maintain all HTML tags and structure.`;
                break;
        }

        const prompt = `${baseInstruction}

Here is the HTML content:

${jobData.text}

Important instructions:
- Strictly preserve the original HTML structure, tags, and nesting.
- Do not remove or change any tags, including <ul>, <li>, <p>, <h1>-<h6>, <strong>, <em>, etc.
- Only modify the inner text content as needed.
- If the content has lists (<ul>, <li>), keep the list structure exactly as is. You can enhance or shorten list item text as needed, but never remove or add list items.
- For "Make Longer": Expand content moderately with more details or examples, but do not write an essay. Keep the expansion relevant and concise.
- For "Make Shorter": Reduce unnecessary words, make it more concise, but retain all essential information.
- Return ONLY valid final HTML code.
- Do not include any explanations, comments, or markdown formatting.
- If no changes are needed, return the HTML as it is.`;

        const trimmedPrompt = trimPrompt(prompt);
        console.log('Generated prompt for OpenAI:', trimmedPrompt);

        // Call OpenAI directly
        const output = await this.openAIService.getCompletion(trimmedPrompt);

        return output;
    }

    async fetchBlogs() {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        const blogsDetails =
            await this.databaseService.repositories.blogModel.aggregate([
                {
                    $match: {
                        publishStatus: BlogPublishStatus.UPCOMING,
                        scheduleAt: {
                            $gte: startOfToday,
                            $lte: endOfToday,
                        },
                    },
                },
                {
                    $lookup: {
                        from: 'businesses',
                        localField: 'businessId',
                        foreignField: '_id',
                        as: 'business',
                    },
                },
                {
                    $unwind: '$business',
                },
                {
                    $project: {
                        contentPrompt: 0,
                        titlePrompt: 0,
                        'featuredImage.prompt': 0,
                        'featuredImage.referenceUrl': 0,
                        'featuredImage.referenceFrom': 0,
                        'featuredImage.title': 0,
                        'featuredImage.alt': 0,
                        'featuredImage.description': 0,
                        'contentImages.prompt': 0,
                        'contentImages.referenceUrl': 0,
                        'contentImages.referenceFrom': 0,
                        'contentImages.title': 0,
                        'contentImages.alt': 0,
                        'contentImages.description': 0,
                    },
                },
            ]);

        return blogsDetails;
    }

    async updateBlogStatus(id: string, status: BlogPublishStatus) {
        const blog =
            await this.databaseService.repositories.blogModel.findById(id);
        if (!blog) throw new NotFoundException('Blog does not exist!');

        const updatePayload: any = {
            publishStatus: status,
        };

        if (status === BlogPublishStatus.PUBLISHED) {
            updatePayload.publishedAt = new Date();
        } else {
            updatePayload.publishedAt = null;
        }

        await this.databaseService.repositories.blogModel.updateOne(
            { _id: new Types.ObjectId(id) },
            { $set: updatePayload },
        );

        return {};
    }

    async getMetadataOfSourceUrl(sourceUrl: string) {
        //('Calling urlMetadata for:', sourceUrl);
        try {
            const metadata = await urlMetadata(sourceUrl);
            //('metadata===>', metadata);

            // || !metadata['og:image']
            if (!metadata || !metadata.title) {
                //('No valid metadata found for URL:', sourceUrl);
                throw new BadRequestException('Title or Image Not Found!');
            }

            return {
                metaTitle: metadata.title || '',
                metaImage: metadata.image || metadata['og:image'] || '',
                metaDescription: metadata.description || '',
                url: metadata['og:url'] || '',
            };
        } catch (error) {
            console.error('ERROR FETCHING META DATA:');
            throw new BadRequestException('URL is invalid or unreachable!');
        }
    }

    async addBlogSettings(
        businessId: string,
        dto: BlogSettingsDto,
        user: UserDocument,
    ) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        return await this.databaseService.repositories.businessModel.findByIdAndUpdate(
            { _id: new Types.ObjectId(businessId) },
            {
                $set: {
                    blogSettings: dto,
                },
            },
            { new: true },
        );
    }

    async getBlogSettings(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        const updatedBusiness =
            await this.databaseService.repositories.businessModel.findOne({
                _id: new Types.ObjectId(businessId),
            });

        return {
            blogSettings: updatedBusiness.toObject().blogSettings,
        };
    }

    async rewriteBlogPost(blogId: string, user: UserDocument) {
        //('Rewriting blog post with ID====>:', blogId);
        const blog =
            await this.databaseService.repositories.blogModel.findById(blogId);
        if (!blog) {
            throw new NotFoundException('Blog does not exist!');
        }

        if (
            blog.blogContentStatus === BlogContentStatus.PLANNED ||
            !blog.contentHtml
        ) {
            throw new BadRequestException(
                'Only existing blog can be rewritten!',
            );
        }
        const business =
            await this.databaseService.repositories.businessModel.findById(
                blog.businessId,
            );
        if (!business || business.userId.toString() !== user._id.toString()) {
            throw new BadRequestException('User is not the owner of this blog');
        }
        // //('blog before rewrite===>', blog);

        // Check if the blog is already being processed
        if (
            blog.blogContentStatus === BlogContentStatus.GENERATING ||
            blog.blogContentStatus === BlogContentStatus.PUBLISHING ||
            blog.blogContentStatus === BlogContentStatus.PUBLISHED
        ) {
            throw new BadRequestException('Blog is already being processed.');
        }
        const userInfo =
            await this.databaseService.repositories.userModel.findById(
                user._id,
            );
        if (!userInfo?.subscription) {
            throw new BadRequestException('User subscription info not found');
        }
        // check if author exists
        if (!blog.authorId) {
            throw new BadRequestException(
                'Author does not exist for this blog!',
            );
        }

        const remainingCredits =
            userInfo.subscription.totalBlogsCredits -
            userInfo.subscription.blogCreditsUsed;

        if (remainingCredits <= 0) {
            throw new BadRequestException(
                'No remaining blog credits to rewrite this blog!',
            );
        }

        // subtract credits
        await this.databaseService.repositories.userModel.findByIdAndUpdate(
            user._id,
            {
                $inc: {
                    'subscription.blogCreditsUsed': 1,
                },
            },
            { new: true },
        );
        // Update the blog's content status to GENERATING
        blog.blogContentStatus = BlogContentStatus.GENERATING;
        await blog.save();
        // Create a job to rewrite the blog
        const jobData: GenerateBlogContentJobData = {
            blogId: blog._id,
            rewrite: true,  
        };
        await this.queueUtilService.addJob<GenerateBlogContentJobData>({
            queueName: QUEUE_NAMES.BLOG_GENERATION_QUEUE,
            jobName: JOB_NAMES.GENERATE_BLOG_CONTENT,
            data: jobData,
            options: {
                priority: 1,
            },
        });
    }

    async saveBlog(dto: SaveBlogDto, user: UserDocument) {
        console.log('=======>description', dto?.description);

        //find the blog by ID if provided
        let blog = null;
        //('Saving blog with data======>:', dto);
        if (dto.id) {
            blog = await this.databaseService.repositories.blogModel.findById(
                dto.id,
            );
            if (!blog) {
                throw new NotFoundException('Blog does not exist!');
            }
        }
        //('=======> blog', blog);
        // Check if the user is the owner of the blog
        const business =
            await this.databaseService.repositories.businessModel.findById(
                blog?.businessId,
            );
        if (!business) {
            throw new NotFoundException('Business does not exist!');
        }
        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }
        // check if the blogcontent status is not generating or publishing or published
        if (
            blog &&
            (blog.blogContentStatus === BlogContentStatus.GENERATING ||
                blog.blogContentStatus === BlogContentStatus.PUBLISHING ||
                blog.blogContentStatus === BlogContentStatus.PUBLISHED)
        ) {
            throw new BadRequestException(
                'Blog is already being processed or published.',
            );
        }

        // only update the blog with the provided dto
        const shouldUpdateTitleDate =
            dto.title != null &&
            dto.title !== undefined &&
            dto.title !== blog.title;

        // now check if shouldUpdateTitleDate is true then check the dto.title already exists in the blog collection
        if (shouldUpdateTitleDate) {
            const existingBlog =
                await this.databaseService.repositories.blogModel.findOne({
                    title: dto.title,
                });
            if (existingBlog && existingBlog._id.toString() !== dto.id) {
                throw new BadRequestException('Title already exists!');
            }
        }

        //('blogId======>:', dto.id);
        //('Saving blog with data:', dto);

        // update the featureImage object url
        if (dto.featureImageUrl) {
            // //('Feature image URL provided:', dto.featureImageUrl);
            blog.featureImage = {
                url: dto.featureImageUrl,
            };
        }

        // only update the blog with the provided dto
        const updatedBlog =
            await this.databaseService.repositories.blogModel.findByIdAndUpdate(
                { _id: dto.id },
                {
                    $set: {
                        ...dto,
                        ...(dto.featureImageUrl && {
                            'featuredImage.url': dto.featureImageUrl,
                        }),
                        titleUpdatedAt: shouldUpdateTitleDate
                            ? new Date()
                            : blog.titleUpdatedAt,
                    },
                },
                { new: true },
            );
        console.log('Blog saved successfully:', updatedBlog.featuredImage);
        return 'Blog saved successfully!';
    }
}
