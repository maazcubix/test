import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';
import { DatabaseService } from 'src/database/database.service';
import { JOB_NAMES, QUEUE_NAMES } from 'src/queue/constants/queue.constants';
import { QueueUtil } from 'src/queue/queue-utils.service';
import { GenerateBlogContentJobData } from 'src/queue/types/queue-data.types';

@Injectable()
export class BlogCronService {
    private readonly logger = new Logger(BlogCronService.name);

    constructor(
        private databaseService: DatabaseService,
        private readonly queueUtilService: QueueUtil,
    ) {}

    @Cron('*/15 * * * *') // Every 15 minutes
    async handleBlogCreation() {
        this.logger.log('Running scheduled blog generation job...');

        const oneWeekAheadStart = new Date();
        oneWeekAheadStart.setHours(0, 0, 0, 0);
        oneWeekAheadStart.setDate(oneWeekAheadStart.getDate() + 7);

        const oneWeekAheadEnd = new Date(oneWeekAheadStart);
        oneWeekAheadEnd.setHours(23, 59, 59, 999);
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        const upcomingTitles =
            await this.databaseService.repositories.blogModel.find({
                publishStatus: BlogPublishStatus.UPCOMING,
                $or: [
                    {
                        contentHtml: null,
                    },
                    {
                        contentHtml: { $exists: false },
                    },
                ],
                scheduleAt: {
                    $gte: tomorrow,
                    $lte: oneWeekAheadEnd,
                },
            });

        // console.log('upcoming title', upcomingTitles);

        let queuedCount = 0;

        for (const title of upcomingTitles) {
            console.log(title.businessId, 'business id is ');
            const business =
                await this.databaseService.repositories.businessModel.findById(
                    title.businessId,
                );

            if (!business) {
                this.logger.warn(`Business not found for blog: ${title._id}`);
                continue;
            }

            const user =
                await this.databaseService.repositories.userModel.findById(
                    business.userId,
                );

            if (!user) {
                this.logger.warn(
                    `User not found for business: ${business._id}`,
                );
                continue;
            }

            // Queue blog generation
            await this.queueUtilService.addJob<GenerateBlogContentJobData>({
                queueName: QUEUE_NAMES.BLOG_GENERATION_QUEUE,
                jobName: JOB_NAMES.GENERATE_BLOG_CONTENT,
                data: {
                    blogId: title._id,
                },
            });

            queuedCount++;
        }

        this.logger.log(
            `Queued ${queuedCount} titles (out of ${upcomingTitles.length}) for blog generation.`,
        );
    }
}

// const remainingCredits =
//     user.subscription?.totalBlogsCredits -
//     user.subscription?.blogCreditsUsed;

// if (remainingCredits <= 0) {
//     this.logger.warn(
//         `User ${user._id} has no remaining blog credits. Skipping blog ${title._id}`,
//     );
//     continue;
// }
