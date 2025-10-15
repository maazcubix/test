import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import mongoose from 'mongoose';
import { StatesQueryDto } from './dtos/states.query.dto';

@Injectable()
export class StatesService {
    constructor(private readonly databaseService: DatabaseService) {}
    async getAllStates(query: StatesQueryDto) {
        const { search, countryId } = query;
        const rgx = (pattern) => new RegExp(`.*${pattern}.*`);
        const searchRgx = search ? rgx(search) : undefined;

        const matchStage = {
            countryId: new mongoose.Types.ObjectId(countryId),
            ...(searchRgx
                ? { name: { $regex: searchRgx, $options: 'i' } }
                : {}),
        };

        const states = await this.databaseService.repositories.stateModel
            .aggregate([
                { $match: matchStage },
                {
                    $project: {
                        name: 1,
                        countryId: 1,
                    },
                },
            ])
            .exec();

        return states;
    }
}
