// src/subscription/subscription-util.service.ts
import { Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class SubscriptionUtilService {
    constructor(private databaseService: DatabaseService) {}
    isFreePlanExhausted(subscription: any): boolean {
        return (
            subscription.hasUsedFreePlan &&
            subscription.totalBlogsCredits <= subscription.blogCreditsUsed
        );
    }

    buildEmptySubscription() {
        return {
            isSubscriptionActive: false,
            subscriptionPlanId: null,
            cancellationRequested: false,
            subscriptionStartDate: null,
            subscriptionEndDate: null,
        };
    }
    async handleSubscriptionExpiry(userId: Types.ObjectId): Promise<void> {
        // fetch all businesses for the user (works for 1 or many)
        const businesses =
            await this.databaseService.repositories.businessModel.find(
                { userId },
                { _id: 1 },
            );

        if (!businesses.length) return;

        const businessIds = businesses.map((b) => b._id);

        // 1️⃣ Reset Business.nextTitleCreationDate
        await this.databaseService.repositories.businessModel.updateMany(
            { _id: { $in: businessIds } },
            { $set: { nextTitleCreationDate: null } },
        );

        // 2️⃣ Reset Blog.scheduleAt and Blog.publishedAt
        await this.databaseService.repositories.blogModel.updateMany(
            { businessId: { $in: businessIds } },
            {
                $set: {
                    scheduleAt: null,
                    publishedAt: null,
                    publishStatus: BlogPublishStatus.UPCOMING,
                },
            },
        );
    }
    // add other shared logic helpers here...
}
