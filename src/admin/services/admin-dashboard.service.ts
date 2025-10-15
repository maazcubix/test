import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class AdminDashboardService {
    constructor(private databaseService: DatabaseService) {}
    async DashboardData() {
        return {};
    }
}
