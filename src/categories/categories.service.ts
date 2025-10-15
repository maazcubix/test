import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import axios from 'axios';
import { Helpers } from 'src/common/utils/helper';
import { Category } from './categories.schema';
import { DatabaseService } from 'src/database/database.service';
import { Types } from 'mongoose';
import { AuthorsService } from 'src/authors/authors.service';

@Injectable()
export class CategoriesService {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly authorService: AuthorsService,
    ) {}
    create(createCategoryDto: CreateCategoryDto) {
        return 'This action adds a new category';
    }

    findAll(businessId: string) {
        return this.databaseService.repositories.categoryModel.find({
            businessId: new Types.ObjectId(businessId),
        });
    }

    findOne(id: number) {
        return `This action returns a #${id} category`;
    }

    update(id: number, updateCategoryDto: UpdateCategoryDto) {
        return `This action updates a #${id} category`;
    }

    remove(id: number) {
        return `This action removes a #${id} category`;
    }

    async fetchWordpressCategories(businessId: string, url: string) {
        try {
            const { data } = await axios.get(`${url}/wp-json/wp/v2/categories`);

            const categories = data.map(Helpers.mapCategory);
            console.log(categories, 'catehroies form worddwdwd');
            return categories;
        } catch (error) {
            await this.authorService.clearIntegration(businessId);

            throw new Error(
                `Failed to fetch categories from WordPress: ${error.message}`,
            );
        }
    }

    async upsertCategories(businessId: string, categories: Category[]) {
        const _id = new Types.ObjectId(businessId);
        const ops = categories.map((cat) => ({
            updateOne: {
                filter: { businessId: _id, id: cat.id }, // match by business + externalId
                update: {
                    $set: {
                        businessId: _id,
                        id: cat.id,
                        name: cat.name,
                        slug: cat.slug,
                        description: cat.description,
                    },
                },
                upsert: true,
            },
        }));

        return this.databaseService.repositories.categoryModel.bulkWrite(ops);
    }

    async fetchStrapiCategories(
        businessId: string,
        url: string,
        token: string,
    ) {
        console.log('i am rnninfn');

        try {
            const { data } = await axios.get(`${url}/api/categories`, {
                headers: {
                    Authorization: `Bearer ${token}`, // send token in header
                },
            });

            // Strapi usually nests attributes under "data"
            const categories = data.data.map((item: any) =>
                Helpers.mapCategory({
                    id: item.id,
                    name: item.attributes.name,
                    slug: item.attributes.slug,
                    description: item.attributes.description,
                }),
            );
            console.log(categories, 'categoris ');
            return categories;
        } catch (error) {
            console.error(
                'Error fetching categories from Strapi:',
                error.message,
            );
            await this.authorService.clearIntegration(businessId);

            // rethrow or return empty array based on your needs
            throw new Error('Failed to fetch categories from Strapi');
        }
    }

    async syncCategories(businessId: string) {
        // 1. Fetch business
        const business = await this.databaseService.repositories.businessModel
            .findById(businessId)
            .lean();
        if (!business) {
            throw new NotFoundException(`Business ${businessId} not found`);
        }

        const { blogIntegration, websiteUrl } = business;
        if (!blogIntegration?.provider) {
            throw new BadRequestException(
                `Business ${businessId} has no blog provider configured`,
            );
        }

        let categories: Category[] = [];

        // 2. Decide provider
        switch (blogIntegration.provider) {
            case 'wordpress':
                categories = await this.fetchWordpressCategories(
                    businessId,
                    websiteUrl,
                );
                break;
            case 'strapi':
                categories = await this.fetchStrapiCategories(
                    businessId,
                    websiteUrl,
                    blogIntegration.strapi.apiToken,
                );
                break;
            default:
                throw new BadRequestException(
                    `Unsupported blog provider: ${blogIntegration.provider}`,
                );
        }

        // 3. Insert / Upsert categories
        return this.upsertCategories(businessId, categories);
    }
}
