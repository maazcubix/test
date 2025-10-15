import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Types } from 'mongoose';

import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';
import { QueueUtil } from 'src/queue/queue-utils.service';
import { QUEUE_NAMES, JOB_NAMES } from 'src/queue/constants/queue.constants';
import { PublishBlogJobData } from 'src/queue/types/queue-data.types';
import { DatabaseService } from 'src/database/database.service';
import { BlogContentStatus } from 'src/common/enums/blogContentStatus.enum';
@Injectable()
export class PublishCronService {
    private readonly logger = new Logger(PublishCronService.name);

    constructor(
        private databaseService: DatabaseService,
        private readonly queueUtilService: QueueUtil,
    ) {}

    @Cron(CronExpression.EVERY_10_MINUTES) // Every 15 minutes
    async handleBlogPublishing() {
        // find blogs need to publish
        console.log(new Date(), 'date is ');

        const blogsToPublish = await this.databaseService.repositories.blogModel
            .find({
                publishStatus: BlogPublishStatus.UPCOMING,
                $and: [
                    { scheduleAt: { $ne: null } },
                    { scheduleAt: { $lte: new Date() } },
                ],
            })
            .lean();

        this.logger.log(`Blogs to be piblished ${blogsToPublish.length}`);

        // we have blogs
        if (blogsToPublish.length > 0) {
            // publish blog ids
            const publishBlogIds = [];

            // draft blog ids
            const draftBlogIds = [];

            // queue for publish blogs
            const queue = [];

            blogsToPublish.forEach((item) => {
                // check available for publish
                const availableForPublish =
                    item.blogContentStatus == BlogContentStatus.SCHEDULED;

                if (availableForPublish) {
                    // add in publish array
                    publishBlogIds.push(item._id);

                    // add in queue to publish blog
                    const jobData: PublishBlogJobData = {
                        blogId: item._id as Types.ObjectId,
                    };
                    queue.push(
                        this.queueUtilService.addJob<PublishBlogJobData>({
                            queueName: QUEUE_NAMES.PUBLISH_BLOG_QUEUE,
                            jobName: JOB_NAMES.PUBLISH_BLOG,
                            data: jobData,
                        }),
                    );
                } else {
                    // add in draft array
                    draftBlogIds.push(item._id);
                }
            });

            // update in db and add in queue
            await Promise.all([
                this.databaseService.repositories.blogModel.updateMany(
                    { _id: { $in: publishBlogIds } },
                    { blogContentStatus: BlogContentStatus.PUBLISHING },
                ),
                this.databaseService.repositories.blogModel.updateMany(
                    { _id: { $in: draftBlogIds } },
                    {
                        publishStatus: BlogPublishStatus.DRAFT,
                        blogContentStatus: BlogContentStatus.DRAFT,
                    },
                ),
                ...queue,
            ]);
        }
    }
}

//////////////////////// OLD CODE  ////////////////////////
//////////////////////// OLD CODE  ////////////////////////
//////////////////////// OLD CODE  ////////////////////////
// @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
// async handleBlogPublishing() {
//     this.logger.log('Running daily blog publishing cron...');

//     const startOfToday = new Date();
//     startOfToday.setHours(0, 0, 0, 0);

//     const endOfToday = new Date();
//     endOfToday.setHours(23, 59, 59, 999);

//     // Find blogs scheduled for today with status 'UPCOMING'
//     const blogsToPublish =
//         await this.databaseService.repositories.blogModel.find({
//             status: BlogPublishStatus.UPCOMING,
//             scheduledAt: {
//                 $gte: startOfToday,
//                 $lte: endOfToday,
//             },
//         });

//     // Queue each blog for publishing
//     for (const blog of blogsToPublish) {
//         const jobData: PublishBlogJobData = {
//             blogId: blog._id as Types.ObjectId,
//         };

//         await this.queueUtilService.addJob<PublishBlogJobData>({
//             queueName: QUEUE_NAMES.PUBLISH_BLOG_QUEUE,
//             jobName: JOB_NAMES.PUBLISH_BLOG,
//             data: jobData,
//         });
//     }

//     this.logger.log(
//         `Queued ${blogsToPublish.length} blogs for publishing.`,
//     );
// }
