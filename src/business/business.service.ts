import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import {
    CreateBusinessDto,
    OfferingDto,
    StrapiDto,
    WordpressDto,
} from './dtos/business.onboarding.dto';
import { DatabaseService } from 'src/database/database.service';
import { UsersService } from 'src/users/users.service';
import { UserDocument } from 'src/users/user.schema';

import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { BusinessType } from 'src/common/enums/businessType.enum';
import { BlogScheduleDto } from './dtos/business.schedule.dto';
import { Helpers } from 'src/common/utils/helper';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { KeywordsService } from 'src/keywords/keywords.service';
import { QueueUtil } from 'src/queue/queue-utils.service';
import {
    onboardingStepOrder,
    OnboardingSteps,
} from 'src/common/enums/onboardingSteps.enum';
import { AuthorsService } from 'src/authors/authors.service';
import { UpdateBlogScheduleDto } from './dtos/update.business.schedule.dto';
import { TitleMonthCronService } from 'src/schedular/generate.titles.schedular';
import { BlogTitleCreationType } from 'src/common/enums/blogTitleCreationType.enum';
import { BlogService } from 'src/blog/blog.services';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';

import * as fs from 'fs';
import * as path from 'path';
import { BlogIntegrationDto } from './dtos/BusinessIntegration.dto';
import { CategoriesService } from 'src/categories/categories.service';
import { Category } from 'src/categories/categories.schema';
@Injectable()
export class BusinessService {
    constructor(
        private databaseService: DatabaseService,
        private userService: UsersService,
        private configService: ConfigService,
        private keywordsService: KeywordsService,
        private queueUtilService: QueueUtil,
        private authorsService: AuthorsService,
        private titleMonthCronService: TitleMonthCronService,
        private blogService: BlogService,
        private categoryService: CategoriesService,
    ) {}

    async getOfferingMetadata(businessId: string, link: string) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business not found');
        const websiteUrl = business.businessWebsiteUrl;
        console.log('api hit get metadata');

        const fullLink =
            websiteUrl.replace(/\/$/, '') + '/' + link.replace(/^\//, '');
        const metaData =
            await this.blogService.getMetadataOfSourceUrl(fullLink);

        const name = metaData?.metaTitle ?? '';
        const metaImage = metaData?.metaImage ?? null;
        const description = metaData?.metaDescription ?? '';
        return { name, metaImage, description };
    }
    async updateOnboardingStepIfForward(
        userModel,
        userId: Types.ObjectId,
        targetStep: OnboardingSteps,
    ) {
        const userRecord = await userModel.findById(userId);

        const currentStep = userRecord?.onboardingStep;

        if (
            !currentStep ||
            onboardingStepOrder[targetStep] > onboardingStepOrder[currentStep]
        ) {
            await userModel.updateOne(
                { _id: userId },
                {
                    $set: {
                        onboardingStep: targetStep,
                    },
                },
            );
        }
    }

    async businessOnboarding(dto: CreateBusinessDto, user: UserDocument) {
        const {
            brandName,
            industry,
            businessWebsiteUrl,
            businessType,
            description,
            country,
            city,
            state,
            language,
        } = dto;

        // Upsert business info
        const business =
            await this.databaseService.repositories.businessModel.findOneAndUpdate(
                { userId: new Types.ObjectId(user?._id) },
                { $set: dto },
                { new: true, upsert: true },
            );

        //Update onboarding step
        await this.updateOnboardingStepIfForward(
            this.databaseService.repositories.userModel,
            user._id,
            OnboardingSteps.BUSINESS_OFFERINGS,
        );
        return business;
    }

    async addBusinessOfferings(
        id: string | undefined,
        dto: OfferingDto | OfferingDto[],
        user: UserDocument,
    ) {
        const business =
            await this.databaseService.repositories.businessModel.findById(id);

        if (!business) {
            throw new NotFoundException('Business Not Found!');
        }

        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        // Add the offerings to the business
        if (Array.isArray(dto)) {
            business.offerings.push(...dto);
        } else {
            business.offerings.push({ ...dto });
        }

        const result = await business.save();
        console.log('Business offerings updated:', result.offerings);
        return result;
    }

    async addBusinessSchedule(
        id: string,
        dto: BlogScheduleDto,
        user: UserDocument,
    ) {
        const business =
            await this.databaseService.repositories.businessModel.findById(id);

        if (!business) {
            throw new NotFoundException('Business Not Found!');
        }

        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        // Check if schedules are actually different BEFORE update
        const currentScheduleStr = JSON.stringify(
            business.postingSchedule ?? [],
        );
        const newScheduleStr = JSON.stringify(dto.schedule ?? []);
        // console.log(
        //     'CurrrentSchedule',
        //     currentScheduleStr,
        //     'NewScheduleStr',
        //     newScheduleStr,
        // );
        if (
            business.postingSchedule.length !== 0 &&
            currentScheduleStr !== newScheduleStr
        ) {
            // console.log('Changes detected! Inside Update Schedule');
            // Update business schedule
            await this.databaseService.repositories.businessModel.updateOne(
                { _id: new Types.ObjectId(id) },
                { postingSchedule: dto.schedule },
                { runValidators: true },
            );

            // Update future titles
            const futureTitles =
                await this.databaseService.repositories.blogModel
                    .find({
                        businessId: business._id,
                        titleCreationType: BlogTitleCreationType.API,
                        scheduleAt: { $gt: new Date() },
                        publishStatus: {
                            $in: [
                                BlogPublishStatus.UPCOMING,
                                BlogPublishStatus.PUBLISHED,
                            ],
                        },
                    })
                    .sort({ scheduleAt: 1 });

            const updatedBusiness =
                await this.titleMonthCronService.updateScheduleDatesOfBlogs(
                    futureTitles,
                    dto.schedule,
                );

            await this.titleMonthCronService.generate1MonthTitleAnd1WeekBlogs(
                updatedBusiness,
            );
        } else if (business.postingSchedule.length === 0) {
            console.log('Setting Schedule for the first time');
            // If there was no schedule before, we can just update it
            await this.databaseService.repositories.businessModel.updateOne(
                { _id: new Types.ObjectId(id) },
                { postingSchedule: dto.schedule },
                { runValidators: true },
            );
        } else {
            console.log('No change in schedule detected. Skipping update.');
        }

        return {};
    }

    async updateBusinessSchedule(
        id: string,
        dto: UpdateBlogScheduleDto,
        user: UserDocument,
    ) {
        const business =
            await this.databaseService.repositories.businessModel.findById(id);

        // console.log(business);

        if (!business) {
            throw new NotFoundException('Business Not Found!');
        }

        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        await this.databaseService.repositories.businessModel.updateOne(
            { _id: new Types.ObjectId(id) },
            { postingSchedule: dto.schedule },
            { runValidators: true },
        );

        return {};
    }

    async viewBusinessDetails(businessId: string, user: JwtUser) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business Not Found!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business',
            );

        const businessObj = business.toObject();
        return businessObj;
        // return {
        //     ...businessObj,
        //     offerings:
        //         businessObj.businessType === BusinessType.PRODUCTS
        //             ? businessObj.products
        //             : businessObj.services,
        // };
    }

    async fetchUserBusiness(user: JwtUser) {
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                userId: new Types.ObjectId(user?._id),
            });
        // console.log('business', business);
        if (!business) throw new NotFoundException('Business Not Found!');
        const businessObj = business.toObject();

        return businessObj;
        // {
        //     ...businessObj,
        //     offerings:
        //         business.businessType === BusinessType.PRODUCTS
        //             ? business.products
        //             : business.services,
        // };
    }
    async businessIntegration(
        businessId: string,
        user: UserDocument,
        dto: BlogIntegrationDto,
    ) {
        try {
            if (dto.provider === 'wordpress') {
                return this.businessWordpressIntegration(
                    businessId,
                    user,
                    dto.wordpress,
                );
            }

            if (dto.provider === 'strapi') {
                return this.businessStrapiIntegration(
                    businessId,
                    user,
                    dto.strapi,
                );
            }

            throw new BadRequestException('Unsupported blog integration type');
        } catch (error) {
            console.log(error, 'o i got error');

            await this.authorsService.clearIntegration(businessId);
            throw new Error(error);
        }
    }

    async businessWordpressIntegration(
        id: string,
        user: UserDocument,
        wordpressDto: WordpressDto,
    ) {
        const { wordpressAppPass, wordpressUsername, websiteUrl } =
            wordpressDto;
        console.log('==========> websiteUrl', websiteUrl);

        const business =
            await this.databaseService.repositories.businessModel.findById(id);

        // console.log('Business:', business);
        if (!business) {
            throw new NotFoundException('Business not found');
        }
        const base64Credentials = Buffer.from(
            `${wordpressUsername}:${wordpressAppPass}`,
        ).toString('base64');
        await this.databaseService.repositories.businessModel.updateOne(
            { _id: business._id },
            {
                $set: {
                    blogIntegration: {
                        provider: 'wordpress',
                        wordpress: {
                            ...wordpressDto,
                            apiKey: base64Credentials,
                        },
                        strapi: null,
                    },
                    websiteUrl,
                },
            },
        );
        // fetch and sync authors
        const authors = await this.authorsService.syncAuthorsByProvider(
            id,
            user,
        );
        await this.categoryService.syncCategories(id);

        // Update onboarding step for user
        await this.updateOnboardingStepIfForward(
            this.databaseService.repositories.userModel,
            user._id,
            OnboardingSteps.BUSINESS_SCHEDULE,
        );
        return {};
    }

    async getBusinessOfferings(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        // console.log('bus', business);
        if (!business) throw new NotFoundException('Business Not Found!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business',
            );

        const businessObj = business.toObject();

        return {
            businessId: businessObj?._id,
            businessType: businessObj?.businessType,
            offerings: businessObj.offerings ?? [],
        };
    }

    async getBusinessSchedule(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business Not Found!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business',
            );

        const businessObj = business.toObject();

        return {
            businessId: businessObj?._id,
            schedule: businessObj.postingSchedule ?? [],
        };
    }

    async getBusinessIntegration(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business Not Found!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business',
            );

        const businessObj = business.toObject();

        return {
            businessId: businessObj?._id,
            wordpress: businessObj?.blogIntegration?.wordpress ?? null,
            strapi: businessObj?.blogIntegration?.strapi ?? null,
        };
    }
    async businessStrapiIntegration(
        id: string,
        user: UserDocument,
        strapiDto: StrapiDto,
    ) {
        const { url, apiToken } = strapiDto;

        const business =
            await this.databaseService.repositories.businessModel.findById(id);

        if (!business) {
            throw new NotFoundException('Business not found');
        }

        // Update blog integration object

        // Example: fetch authors from Strapi
        await this.databaseService.repositories.businessModel.updateOne(
            { _id: business._id },
            {
                $set: {
                    blogIntegration: {
                        provider: 'strapi',
                        strapi: { ...strapiDto },
                        wordpress: null, // clear if switching
                    },
                    websiteUrl: url,
                },
            },
        );
        const authors = await this.authorsService.syncAuthorsByProvider(
            id,
            user,
        );

        await this.categoryService.syncCategories(id);

        // Sync into your system
        // await this.authorsService.syncAuthorsFromStrapi(id, user, authors);

        // Update onboarding step

        await this.updateOnboardingStepIfForward(
            this.databaseService.repositories.userModel,
            user._id,
            OnboardingSteps.BUSINESS_SCHEDULE,
        );

        return {};
    }

    async deleteOfferingsById(businessId: string, offeringId: string) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        // console.log(business);

        if (!business) {
            throw new NotFoundException('Business not found');
        }

        const updateResult =
            await this.databaseService.repositories.businessModel.updateOne(
                { _id: new Types.ObjectId(businessId) },
                {
                    $pull: {
                        // products: { _id: new Types.ObjectId(offeringId) },
                        // services: { _id: new Types.ObjectId(offeringId) },
                        offerings: { _id: new Types.ObjectId(offeringId) },
                    },
                },
            );

        if (updateResult.modifiedCount === 0) {
            throw new NotFoundException(
                'Offering not found in products or services',
            );
        }
        // console.log(updateResult);

        return updateResult;
    }

    async updateOfferingById(
        businessId: string,
        offeringId: string,
        updatedData: OfferingDto,
    ) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );

        if (!business) {
            throw new NotFoundException('Business not found');
        }

        const objectId = new Types.ObjectId(offeringId);

        const isOfferingExists = business.offerings?.some(
            (item: any) => item._id.toString() === offeringId,
        );

        // const isService = business.services?.some(
        //     (item: any) => item._id.toString() === offeringId,
        // );

        if (!isOfferingExists) {
            throw new NotFoundException('Offering not found!');
        }

        // const arrayPath = isProduct ? 'products' : 'services';

        const updateResult =
            await this.databaseService.repositories.businessModel.updateOne(
                {
                    _id: new Types.ObjectId(businessId),
                    [`${'offerings'}._id`]: objectId,
                },
                {
                    $set: Object.fromEntries(
                        Object.entries(updatedData).map(([key, value]) => [
                            `${'offerings'}.$.${key}`,
                            value,
                        ]),
                    ),
                },
            );

        if (updateResult.modifiedCount === 0) {
            throw new BadRequestException('Failed to update offering');
        }

        return updateResult;
    }

    async saveBusinessSettings(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );

        if (!business) {
            throw new NotFoundException('Business not found');
        }
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business',
            );
        if (
            !business.postingSchedule ||
            business.postingSchedule.length === 0
        ) {
            throw new BadRequestException('Please set the schedule!');
        }
        await this.processKeywordsForBusiness(
            new Types.ObjectId(business._id as string),
            {
                brandName: business.brandName,
                industry: business.industry,
                description: business.description,
                businessWebsiteUrl: business.businessWebsiteUrl,
            },
            this.configService.get<string>('IS_DEV') === 'true',
        );
        //Mark user as onboarded
        const updatedUser = await this.userService.setIsOnboardedFlag(
            user,
            true,
        );

        // generate 1 month titles and 1 week blogs
        await this.titleMonthCronService.generate1MonthTitleAnd1WeekBlogs(
            business,
        );

        return updatedUser;
    }

    async disConnectWordpress(businessId: string, user: UserDocument) {
        console.log('======> disconnect api hit');
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        //  Disconnect WP on business
        return await this.databaseService.repositories.businessModel.updateOne(
            { _id: businessId },
            { $set: { wordpress: null, websiteUrl: null } },
        );
    }

    async processKeywordsForBusiness(
        businessId: Types.ObjectId,
        {
            brandName,
            industry,
            description,
            businessWebsiteUrl,
        }: {
            brandName: string;
            industry: string;
            description: string;
            businessWebsiteUrl: string;
        },
        isDev: boolean,
    ) {
        let keywords: any[] = [];
        // console.log('isDev checkinngnggg.......', isDev);
        if (isDev) {
            keywords = Helpers.generateStaticKeywords(
                brandName,
                industry,
                description,
            );
        } else {
            const domainName = new URL(businessWebsiteUrl).hostname.replace(
                /^www\./,
                '',
            );
            console.log('========> domainName:', domainName);

            console.log('IsDev....', isDev);
            const rapidApiKeywords = isDev
                ? JSON.parse(
                      fs.readFileSync(
                          path.join(process.cwd(), 'rapidApi.json'),
                          'utf-8',
                      ),
                  )
                : await this.keywordsService.fetchKeywordSuggestions(
                      domainName,
                  );
            if (!rapidApiKeywords || rapidApiKeywords.length === 0) {
                throw new BadRequestException(
                    'Can not fetch keywords for the business URL',
                );
            }
            console.log('Rapid API Keywords:', rapidApiKeywords);

            const fetchedKeywords = rapidApiKeywords;
            keywords =
                fetchedKeywords.length > 0
                    ? fetchedKeywords
                    : Helpers.generateStaticKeywords(
                          brandName,
                          industry,
                          description,
                      );
        }

        if (!Array.isArray(keywords) || keywords.length === 0) return;

        // === algorithm steps ===

        // 1) Normalize
        const normalized = keywords
            .map((w: any) => ({
                keyword: String(w.keyword ?? '').trim(),
                volume: Math.max(0, Number(w.avg_search_volume ?? 0) || 0),
                kd: Number(w.keyword_difficulty ?? 0) || 0,
            }))
            .filter((k) => k.keyword.length > 0);

        // 2) Deduplicate
        const dedupe = new Map<
            string,
            { keyword: string; volume: number; kd: number }
        >();
        for (const k of normalized) {
            const key = k.keyword.toLowerCase();
            const existing = dedupe.get(key);
            if (!existing || k.volume > existing.volume) {
                dedupe.set(key, {
                    keyword: k.keyword,
                    volume: k.volume,
                    kd: k.kd,
                });
            }
        }
        const uniqueKeywords = Array.from(dedupe.values());

        // 3) Top 50
        const top50 = uniqueKeywords
            .sort((a, b) => b.volume - a.volume)
            .slice(0, 50);
        if (top50.length === 0) return;

        // 4) Scoring
        const baseVolume = top50[0].volume > 0 ? top50[0].volume : 1;
        const calculateFinalScore = (
            volume: number,
            baseVol: number,
            kdRaw: number,
        ) => {
            const v = Math.max(0, Number(volume) || 0);
            const kd = Number.isFinite(kdRaw)
                ? Math.max(0, Math.min(100, kdRaw))
                : 0;
            const volumeScore = (v / baseVol) * 100;
            const penalized = volumeScore * ((100 - kd) / 100);
            const MAX_SCORE = 99;
            return Math.round(Math.max(0, Math.min(MAX_SCORE, penalized)));
        };

        // 5) Build docs
        const keywordDocs = top50.map((item) => ({
            businessId,
            keyword: item.keyword,
            volume: Number(item.volume),
            KD: Number(item.kd),
            score: calculateFinalScore(item.volume, baseVolume, item.kd),
        }));

        console.log('Final top 10 keyword docs:', keywordDocs.slice(0, 10));

        // 6) Insert
        try {
            await this.databaseService.repositories.keywordModel.insertMany(
                keywordDocs,
                { ordered: false },
            );
            console.log(`Inserted ${keywordDocs.length} keyword docs`);
        } catch (err) {
            console.error('keyword insertMany error', err);
        }
    }
}

/*
        const now = new Date();
        for (const scheduleItem of business.postingSchedule) {
            const { day, times } = scheduleItem;

            for (const time of times) {
                for (let offset = 0; offset < 4; offset++) {
                    const scheduleAt = Helpers.getScheduledDateByOffset(
                        day as ScheduleDayEnum,
                        time,
                        offset,
                        now,
                    );

                    const addBlogContentJob = offset === 0;

                    const jobData: GenerateTitleJobData = {
                        businessId: business._id as Types.ObjectId,
                        scheduleAt,
                        addBlogContentJob,
                    };
                    console.log('jobData', jobData);

                    await this.queueUtilService.addJob({
                        queueName: QUEUE_NAMES.TITLE_GENERATION_QUEUE,
                        jobName: JOB_NAMES.GENERATE_TITLE,
                        data: jobData,
                    });
                }
            }
        }
        */
