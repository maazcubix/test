import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { AddAuthorsDto, UpdateAuthorsDto } from './dtos/add.authors.dto';
import { UserDocument } from 'src/users/user.schema';
import { Helpers } from 'src/common/utils/helper';
import axios from 'axios';
import slugify from 'slugify';
import { Types } from 'mongoose';
import { Business, BusinessDocument } from 'src/business/business.schema';

@Injectable()
export class AuthorsService {
    constructor(private databaseService: DatabaseService) {}

    async insertAuthors(data: any[]) {
        if (!data || data.length === 0) {
            console.log('No author data provided.');
            return [];
        }

        const wordpressIds = data.map((a) => a.wordpressId);
        const businessId = data[0]?.businessId;

        // Fetch authors already in DB for this business
        const existingAuthors =
            await this.databaseService.repositories.authorModel.find({
                wordpressId: { $in: wordpressIds },
                businessId,
            });

        // Fetch DB authors that are NOT in the given WordPress data
        const dbAuthorsNotInWP =
            await this.databaseService.repositories.authorModel.find({
                wordpressId: { $nin: wordpressIds },
                businessId,
            });

        const existingIds = new Set(
            existingAuthors.map((a) => String(a.wordpressId)),
        );
        const dbAuthorsIds = new Set(
            dbAuthorsNotInWP.map((a) => String(a.wordpressId)),
        );

        console.log('Authors in DB but not in WordPress =>', dbAuthorsIds);

        // Identify new authors not yet in DB
        let newAuthors = data.filter(
            (a) => !existingIds.has(String(a.wordpressId)),
        );

        // Remove authors from DB that no longer exist in WordPress
        if (dbAuthorsNotInWP.length > 0) {
            await this.databaseService.repositories.authorModel.deleteMany({
                wordpressId: { $in: Array.from(dbAuthorsIds).map(Number) },
            });
        }

        // Check if incoming data explicitly has a default author
        const incomingDefault = data.find((a) => a.isDefault === true);
        console.log(
            'Incoming authors with isDefault true:',
            incomingDefault ? incomingDefault.authorName : 'None',
        );

        if (incomingDefault) {
            // Reset all existing authors' default before insert
            await this.databaseService.repositories.authorModel.updateMany(
                { businessId },
                { $set: { isDefault: false } },
            );
        }

        // Check if DB currently has any default author BEFORE insert
        const currentDefault =
            await this.databaseService.repositories.authorModel.findOne({
                businessId,
                isDefault: true,
            });

        console.log(
            'Current default in DB:',
            currentDefault ? currentDefault.authorName : 'None',
        );

        // Insert new authors
        if (newAuthors.length > 0) {
            const shouldSetFallbackDefault =
                !incomingDefault && !currentDefault;

            if (shouldSetFallbackDefault) {
                console.log(
                    `No default author found in both WordPress and DB. Setting "${newAuthors[0].authorName}" as default.`,
                );
            }

            newAuthors = newAuthors.map((author, index) => ({
                ...author,
                isDefault:
                    author.isDefault ||
                    (shouldSetFallbackDefault && index === 0),
            }));

            const inserted =
                await this.databaseService.repositories.authorModel.insertMany(
                    newAuthors,
                );

            // Verify and log final default author after insert
            const finalDefault =
                await this.databaseService.repositories.authorModel.findOne({
                    businessId,
                    isDefault: true,
                });
            console.log(
                'Final default author in DB after insert:',
                finalDefault ? finalDefault.authorName : 'None',
            );

            return inserted;
        }

        // 🔹 Fallback: Ensure DB has a default even if no new authors were inserted
        const defaultCheck =
            await this.databaseService.repositories.authorModel.findOne({
                businessId,
                isDefault: true,
            });

        if (!defaultCheck) {
            const firstAuthor =
                await this.databaseService.repositories.authorModel.findOne({
                    businessId,
                });

            if (firstAuthor) {
                await this.databaseService.repositories.authorModel.updateOne(
                    { _id: firstAuthor._id },
                    { $set: { isDefault: true } },
                );
                console.log(
                    `No default found. Set "${firstAuthor.authorName}" as default in DB.`,
                );
            }
        }

        return [];
    }

    async fetchAuthors(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                _id: new Types.ObjectId(businessId),
            });

        // console.log(business);
        if (!business) throw new NotFoundException('Business not found!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        return await this.databaseService.repositories.authorModel
            .find({ businessId: new Types.ObjectId(businessId) })
            .select('_id style authorName isDefault');
    }

    async addNewAuthor(
        businessId: string,
        dto: AddAuthorsDto,
        user: UserDocument,
    ) {
        // console.log(businessId);
        const { email, authorName, password, isDefault } = dto;

        const business =
            await this.databaseService.repositories.businessModel.findOne({
                _id: new Types.ObjectId(businessId),
            });

        // console.log(business);
        if (!business) throw new NotFoundException('Business not found!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );

        const isWordpress = Boolean(
            business?.blogIntegration?.wordpress?.wordpressUsername,
        );

        const isStrapi = Boolean(business?.blogIntegration?.strapi?.apiToken);
        console.log(isStrapi, isWordpress, 'integraton asre ?');
        if (!isWordpress && !isStrapi)
            throw new BadRequestException('No integration found!');

        const existingAuthor =
            await this.databaseService.repositories.authorModel.findOne({
                email,
            });

        if (existingAuthor)
            throw new BadRequestException(
                'Author with same email already exists!',
            );
        const generatedSlug = slugify(authorName, {
            lower: true,
            strict: true,
        });

        // Prepare WordPress user payload
        const wpUserPayload = {
            username: authorName,
            email,
            password,
            slug: generatedSlug,
            roles: 'author',
        };
        // console.log('wpPayload', wpUserPayload);

        // Call WordPress API

        let author;
        if (isWordpress) {
            author = await this.upsertWordpressAuthor(
                business.websiteUrl,
                business.blogIntegration.wordpress.apiKey,
                wpUserPayload,
            );
        }
        if (isStrapi) {
            const { blogIntegration } = business;
            const { strapi } = blogIntegration;
            const payload = { ...wpUserPayload, name: wpUserPayload?.username };
            const { data } = await this.upsertStrapiAuthor(
                strapi.url,
                strapi.apiToken,
                payload,
            );
            author = data;
        }
        console.log('author from ', author);
        // If new DTO has isDefault true, unset existing default
        if (isDefault) {
            await this.databaseService.repositories.authorModel.updateMany(
                {
                    businessId: new Types.ObjectId(businessId),
                    isDefault: true,
                },
                { $set: { isDefault: false } },
            );
        }
        // Save author to DB
        const newAuthor =
            await this.databaseService.repositories.authorModel.create({
                authorName,
                businessId: business?._id,
                wordpressId: author?.id,
                isDefault,
                email,
                slug: generatedSlug,
                password: await Helpers.hashPassword(password),
            });
        delete newAuthor.password;
        delete newAuthor.email;

        return newAuthor;
    }

    async updateAuthor(
        businessId: string,
        id: string,
        dto: UpdateAuthorsDto,
        user: UserDocument,
    ) {
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                _id: new Types.ObjectId(businessId),
            });
        if (!business) throw new NotFoundException('Business not found!');
        if (business.userId.toString() !== user._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );

        if (
            !business?.blogIntegration.wordpress.wordpressUsername ||
            !business?.blogIntegration.wordpress?.apiKey
        )
            throw new BadRequestException('WordPress is not integrated!');

        // If new DTO has isDefault true, unset existing default
        if (dto.isDefault) {
            await this.databaseService.repositories.authorModel.updateMany(
                {
                    businessId: new Types.ObjectId(businessId),
                    isDefault: true,
                    _id: { $ne: new Types.ObjectId(id) }, // Exclude the current author
                },
                { $set: { isDefault: false } },
            );
        }
        // Save author to DB
        const updatedAuthor =
            await this.databaseService.repositories.authorModel
                .findByIdAndUpdate(
                    id,
                    {
                        $set: dto,
                    },
                    { new: true },
                )
                .select('_id authorName style isDefault');

        // if (authorName) {
        //     // Prepare WordPress user payload
        //     const wpUserPayload = {
        //         username: authorName,
        //     };
        //     // Call WordPress API
        //     await this.upsertWordpressAuthor(
        //         business.websiteUrl,
        //         business.wordpress.apiKey,
        //         wpUserPayload,
        //         Number(updatedAuthor?.wordpressId),
        //     );
        // }

        return updatedAuthor;
    }

    async upsertWordpressAuthor(
        brandUrl: string,
        apiKey: string,
        payload: any,
        wordpressId?: number,
    ) {
        const cleanedUrl = brandUrl.replace(/\/+$/, ''); // remove trailing slashes

        const url = wordpressId
            ? `${cleanedUrl}/wp-json/wp/v2/users/${wordpressId}` // Update
            : `${cleanedUrl}/wp-json/wp/v2/users`; // Create

        try {
            const response = await axios({
                method: 'post',
                url,
                data: payload,
                headers: {
                    Authorization: `Basic ${apiKey}`,
                    'Content-Type': 'application/json',
                },
            });

            return response.data;
        } catch (error) {
            console.error(
                'Error syncing WordPress user:',
                error.response?.data || error.message,
            );
            throw new BadRequestException(
                error.response?.data ?? 'Failed to sync WordPress author',
            );
        }
    }
    private async upsertStrapiAuthor(
        url: string,
        apiKey: string,
        payload: any,
    ) {
        const cleanedUrl = url.replace(/\/+$/, ''); // remove trailing slash

        try {
            const response = await axios.post(
                `${cleanedUrl}/api/authors`,
                { data: payload }, // Strapi expects { data: ... }
                {
                    headers: {
                        Authorization: `Bearer ${apiKey}`,
                        'Content-Type': 'application/json',
                    },
                },
            );
            return response.data;
        } catch (error: any) {
            console.error(
                'Failed to create Strapi Author:',
                error.response.data.error.details.errors,
            );
            throw new BadRequestException('Failed to add author to Strapi!');
        }
    }

    async fetchWordpressAuthors(
        businessId: string,
        url: string,
        apiKey: string,
    ) {
        const cleanedUrl = url.replace(/\/+$/, ''); // remove trailing slashes
        const options = {
            method: 'GET',
            url: `${cleanedUrl}/wp-json/wp/v2/users?roles=author`,
            headers: {
                Authorization: `Basic ${apiKey}`,
            },
        };

        // console.log('Request =>', options);

        try {
            const response = await axios.request(options);
            // console.log('Response =>', response.data);
            return response.data;
        } catch (error) {
            console.log(error.status);
            console.error(
                'Failed to fetch authors from WordPress:',
                error.message,
            );
            if (
                error.status === 404 ||
                error.status === 401 ||
                error.status === 400
            ) {
                await this.clearIntegration(businessId);
                throw new BadRequestException(
                    'Invalid wordpress credentials provided!',
                );
            } else {
                throw new BadRequestException(
                    'Failed to fetch authors from WordPress',
                );
            }
        }
    }

    async getDefaultAuthor(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findById(
                businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        return await this.databaseService.repositories.authorModel
            .findOne({
                businessId: new Types.ObjectId(businessId),
                isDefault: true,
            })
            .select('_id authorName style');
    }

    // write a method to get author by id
    async getAuthorById(id: string, businessId: string) {
        const author = await this.databaseService.repositories.authorModel
            .findOne({
                _id: new Types.ObjectId(id),
                businessId: new Types.ObjectId(businessId),
            })
            .select('authorName');
        if (!author) throw new NotFoundException('Author not found!');
        // console.log('author name ====>', author);
        return author;
    }
    async syncAuthorsByProvider(businessId: string, user: UserDocument) {
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                _id: new Types.ObjectId(businessId),
            });

        if (!business) throw new NotFoundException('Business not found!');
        if (business.userId.toString() !== user?._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        const provider = business?.blogIntegration?.provider;
        if (!provider) {
            throw new BadRequestException('No blog provider integrated!');
        }

        switch (provider) {
            case 'wordpress':
                return this.syncAuthors(business);

            case 'strapi':
                return this.syncStrapiAuthors(business);

            default:
                throw new BadRequestException(
                    `Unsupported blog provider: ${provider}`,
                );
        }
    }
    // method to sync authors from WordPress
    async syncAuthors(business: BusinessDocument) {
        // Fetch authors from WordPress
        const wordpressAuthors = await this.fetchWordpressAuthors(
            business._id as string,
            business.websiteUrl,
            business.blogIntegration.wordpress.apiKey,
        );
        // console.log('WordPress Authors:', wordpressAuthors);
        if (Array.isArray(wordpressAuthors) && wordpressAuthors.length > 0) {
            const authorsData = wordpressAuthors.map((author) => ({
                authorName: author?.name ?? null,
                slug: author?.slug ?? '',
                wordpressId: author?.id ?? null,
                businessId: business._id,
                email: author?.email ?? null,
            }));
            const result = await this.insertAuthors(authorsData);
            console.log('Sync result:', result);
            return result;
        }
        return [];
    }

    async syncStrapiAuthors(business: BusinessDocument) {
        console.log('i m ruunnnn');

        // Fetch authors from Strapi
        const strapiResponse = await this.fetchStrapiAuthors(
            business._id as string,
            business.websiteUrl,
            business.blogIntegration.strapi.apiToken,
        );

        const strapiAuthors = Array.isArray(strapiResponse.data)
            ? strapiResponse.data
            : [];

        if (strapiAuthors.length > 0) {
            const authorsData = strapiAuthors.map((author: any) => ({
                authorName: author?.attributes?.name ?? null,
                slug: author?.attributes?.slug ?? '',
                wordpressId: author?.id?.toString() ?? null, // reuse this field for Strapi ID
                businessId: business._id,
                email: author?.attributes?.email ?? null,
            }));

            const result = await this.insertAuthors(authorsData);
            console.log('Strapi Sync result:', result);
            return result;
        }

        return [];
    }

    async fetchStrapiAuthors(businessId: string, url: string, apiKey: string) {
        const cleanedUrl = url.replace(/\/+$/, ''); // remove trailing slashes
        const options = {
            method: 'GET',
            url: `${cleanedUrl}/api/authors`, // ✅ plural
            headers: {
                Authorization: `Bearer ${apiKey}`, // ✅ Strapi expects Bearer, not Basic
            },
        };

        try {
            const response = await axios.request(options);
            return response.data;
        } catch (error: any) {
            console.error(
                'Failed to fetch authors from Strapi:',
                error.message,
            );
            if (
                error.response?.status === 404 ||
                error.response?.status === 401 ||
                error.response?.status === 400
            ) {
                await this.clearIntegration(businessId);
                throw new BadRequestException(
                    'Invalid Strapi credentials or endpoint!',
                );
            } else {
                throw new BadRequestException(
                    'Failed to fetch authors from Strapi',
                );
            }
        }
    }
    async clearIntegration(businessId: string): Promise<void> {
        await this.databaseService.repositories.businessModel.updateOne(
            { _id: businessId },
            {
                $set: {
                    'blogIntegration.provider': null,
                    'blogIntegration.wordpress': null,
                    'blogIntegration.strapi': null,
                },
            },
        );
    }
}
