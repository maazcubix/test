import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class CountriesService {
    constructor(private databaseService: DatabaseService) {}

    async getAllCountries() {
        return await this.databaseService.repositories.countriesModel
            .find({})
            .select('_id name iso2 flag');
    }
}
