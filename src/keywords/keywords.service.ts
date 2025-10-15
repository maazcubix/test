import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isValidObjectId, Types } from 'mongoose';
import { DatabaseService } from 'src/database/database.service';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import axios from 'axios';
import { GenericPaginationDto } from 'src/common/dto/generic.pagination.dto';
import { paginationApiFeature } from 'src/common/utils/pagination';
import { UserDocument } from 'src/users/user.schema';
import { DeleteKeywordsDto } from './dtos/delete.keywords.dto';
import { AddKeywordDto } from './dtos/add-keyword.dto';
import * as fs from 'fs';
import * as path from 'path';
@Injectable()
export class KeywordsService {
    constructor(
        private databaseService: DatabaseService,
        private configService: ConfigService,
    ) {}
    async listKeywords(
        businessId: string,
        user: JwtUser,
        query: GenericPaginationDto,
    ) {
        const { limit, page, search } = query;
        const skip = (page - 1) * limit;

        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );

        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }
        const filter: any = {
            businessId: business._id,
        };
        // search filter only if search term exists'
        if (search?.trim()) {
            filter.keyword = {
                $regex: search.trim(),
                $options: 'i', // case-insensitive search
            };
        }

        const [data, count] = await Promise.all([
            this.databaseService.repositories.keywordModel
                .find(filter)
                .select('_id keyword volume score KD')
                .sort({ score: -1 })
                .skip(skip)
                .limit(limit),
            this.databaseService.repositories.keywordModel.countDocuments(
                filter,
            ),
        ]);
        // console.log('data', data);

        return paginationApiFeature(data, count, limit, skip);
    }
    async addKeyword(
        businessId: string,
        dto: AddKeywordDto,
        user: UserDocument,
    ) {
        // 1. Validate business exists and user owns it

        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        // 2. Check for duplicate keywords
        const existingKeyword =
            await this.databaseService.repositories.keywordModel.findOne({
                businessId: business._id,
                keyword: dto.keyword.toLowerCase(),
            });

        if (existingKeyword) {
            console.log('Existing keywords====>, ', existingKeyword);
            throw new BadRequestException(
                'Keyword already exists for this business!',
            );
        }

        // 3. Generate keyword metadata skip for now

        // 4. Create and save the keyword
        const keywordDoc = {
            businessId: business._id,
            keyword: dto.keyword.trim().toLowerCase(),
            volume: '0', // default to 0
            score: 0, // default score
            KD: 0, // default KD
        };

        console.log('Keyword Doc===>', keywordDoc);

        const savedKeyword =
            await this.databaseService.repositories.keywordModel.create(
                keywordDoc,
            );

        console.log(savedKeyword);
        return savedKeyword;
    }

    async deleteKeyword(
        businessId: string,
        keywordId: string,
        user: UserDocument,
    ) {
        // 1. Input validation
        if (!isValidObjectId(keywordId)) {
            throw new BadRequestException('Invalid keyword ID format!');
        }
        if (!isValidObjectId(businessId)) {
            throw new BadRequestException('Invalid business ID format!');
        }

        // 2. Business validation
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        // 3. Find and delete
        const deletedKeyword =
            await this.databaseService.repositories.keywordModel.findOneAndDelete(
                {
                    _id: new Types.ObjectId(keywordId),
                    businessId: business._id,
                },
            );

        if (!deletedKeyword) {
            throw new NotFoundException(
                'Keyword not found or does not belong to this business!',
            );
        }
        console.log('Deleted Keyword===>', deletedKeyword);

        // 4. Return success response
        return {
            deletedKeyword: deletedKeyword.keyword,
        };
    }
    async deleteManyKeywords(
        businessId: string,
        body: DeleteKeywordsDto,
        user: UserDocument,
    ) {
        const { keywordIds } = body;

        if (Array.isArray(keywordIds)) {
            keywordIds.forEach((id, index) => {
                console.log(
                    `keywordId[${index}]:`,
                    id,
                    'type:',
                    typeof id,
                    'isValid:',
                    isValidObjectId(id),
                );
            });
        }
        // Input validation
        if (
            !keywordIds ||
            !Array.isArray(keywordIds) ||
            keywordIds.length === 0
        ) {
            throw new BadRequestException(
                'keywordIds must be a non-empty array!',
            );
        }

        if (!isValidObjectId(businessId)) {
            throw new BadRequestException('Invalid business ID format!');
        }

        //  Add  limit
        if (keywordIds.length > 100) {
            throw new BadRequestException(
                'Cannot delete more than 100 keywords at once!',
            );
        }

        // Validate each keyword ID format
        const invalidIds = keywordIds.filter((id) => !isValidObjectId(id));
        if (invalidIds.length > 0) {
            throw new BadRequestException(
                `Invalid keyword ID format: ${invalidIds.join(', ')}`,
            );
        }

        // Business validation
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        // Convert to ObjectIds
        const objectIds = keywordIds.map((id) => new Types.ObjectId(id));

        // SECURE deletion with business ownership check
        const deleteResult =
            await this.databaseService.repositories.keywordModel.deleteMany({
                _id: { $in: objectIds },
                businessId: business._id,
            });

        //  Validate results
        if (deleteResult.deletedCount === 0) {
            throw new NotFoundException(
                'No keywords found to delete or they do not belong to this business!',
            );
        }

        console.log(
            `Deleted ${deleteResult.deletedCount} out of ${keywordIds.length} requested keywords`,
        );

        // response
        return {
            deletedCount: deleteResult.deletedCount,
            requestedCount: keywordIds.length,
        };
    }

    async fetchKeywordSuggestions(keyword: string, countryIso?: string) {
        console.log('fetching keywords from url======>');

        const options = {
            method: 'GET',
            url: this.configService.get<string>('KEYWORD_RESEARCH_URL'),
            params: {
                domain: keyword,
                offset: '0',
            },
            headers: {
                'x-rapidapi-key': this.configService.get<string>(
                    'KEYWORD_RESEARCH_API_KEY',
                ),
                'x-rapidapi-host': this.configService.get<string>(
                    'KEYWORD_RESEARCH_HOST',
                ),
            },
        };
        console.log('Request==>', options);

        try {
            const response = await axios.request(options);
            console.log('Response from Rapid API:', response);
            const keywords = response.data.keywords;
            return keywords;
        } catch (error) {
            console.error('Failed to fetch keywords:', error.message);
            return [];
        }
    }

    async getAllKeywords() {
        return await this.databaseService.repositories.keywordModel.find({});
    }
}
