import { Injectable } from '@nestjs/common';
import mongoose from 'mongoose';
import { paginationApiFeature } from 'src/common/utils/pagination';
import { DatabaseService } from 'src/database/database.service';
import { CitiesQueryDto } from './dtos/cities.query.dto';

@Injectable()
export class CitiesService {
    constructor(private readonly databaseService: DatabaseService) {}
    async getAllCities(query: CitiesQueryDto) {
        const { search, stateId } = query;
        const rgx = (pattern) => new RegExp(`.*${pattern}.*`);
        const searchRgx = search ? rgx(search) : undefined;

        const matchStage = {
            stateId: new mongoose.Types.ObjectId(stateId),
            ...(searchRgx
                ? { name: { $regex: searchRgx, $options: 'i' } }
                : {}),
        };

        const cities = await this.databaseService.repositories.cityModel
            .aggregate([
                { $match: matchStage },
                {
                    $project: {
                        name: 1,
                        stateId: 1,
                    },
                },
            ])
            .exec();

        return cities;
    }
}
