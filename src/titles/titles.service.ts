import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { Types } from 'mongoose';
import { paginationApiFeature } from 'src/common/utils/pagination';
import { GetTitlesQueryDto } from './dtos/get.titles.query.dto';

@Injectable()
export class TitlesService {
    constructor(private databaseService: DatabaseService) {}
    async getTitles(
        businessId: string | undefined,
        user: JwtUser,
        query: GetTitlesQueryDto,
    ) {
        const { limit, page, status } = query;
        const skip = (page - 1) * limit;

        const business = businessId
            ? await this.databaseService.repositories.businessModel.findById(
                  businessId,
              )
            : await this.databaseService.repositories.businessModel.findOne({
                  userId: new Types.ObjectId(user._id),
              });

        if (!business) throw new NotFoundException('Business does not exist!');

        if (business.userId.toString() !== user._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }
        const filter: any = {
            businessId: business._id,
        };

        if (status) {
            filter.publishStatus = status;
        }

        const [titles, count] = await Promise.all([
            this.databaseService.repositories.blogModel
                .find(filter)
                .sort({ scheduleAt: 1 }) // 1 for ascending, -1 for descending

                .select(
                    '-contentPrompt -titlePrompt -featuredImage.prompt -contentImages.prompt ',
                )
                .skip(skip)
                .limit(limit),
            this.databaseService.repositories.blogModel.countDocuments(filter),
        ]);
        // console.log(titles, 'krkrkrkr');

        return paginationApiFeature(titles, count, limit, skip);
    }

    async getBlogSources(id: string, user: JwtUser) {
        // Find the blog by id
        const blog = await this.databaseService.repositories.blogModel
            .findById(id)
            .select('sources businessId'); // only fetch sources and businessId for validation

        if (!blog) throw new NotFoundException('Blog does not exist!');

        // Find the business for ownership validation
        const business =
            await this.databaseService.repositories.businessModel.findById(
                blog.businessId,
            );
        if (!business) throw new NotFoundException('Business does not exist!');

        if (business.userId.toString() !== user._id.toString()) {
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        }

        return blog.sources;
    }

    async removeSourceFromBlog(blogId: string, sourceId: string) {
        const updatedBlog =
            await this.databaseService.repositories.blogModel.findByIdAndUpdate(
                blogId,
                {
                    $pull: {
                        sources: { _id: new Types.ObjectId(sourceId) },
                    },
                },
                { new: true }, // return updated document
            );

        if (!updatedBlog) {
            throw new Error('Blog not found or source not removed');
        }

        return updatedBlog;
    }

    async getBlogByTitleId(titleId: string, user: JwtUser) {
        const blogTitle =
            await this.databaseService.repositories.blogModel.findOne({
                _id: new Types.ObjectId(titleId),
            });
        if (!blogTitle)
            throw new NotFoundException('Blog title does not exist!');
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                _id: new Types.ObjectId(blogTitle.businessId),
            });
        if (!business) throw new NotFoundException('Business Not Found!');
        if (business.userId.toString() !== user?._id.toString())
            throw new BadRequestException(
                'User is not the owner of this business!',
            );
        return blogTitle;
    }
}
