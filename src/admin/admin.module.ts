import { Module } from '@nestjs/common';

import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseModule } from 'src/database/database.module';
import { EmailModule } from 'src/email/email.module';

import { AdminDashboardController } from './controllers/admin-dashboard.controller';
import { AdminDashboardService } from './services/admin-dashboard.service';

@Module({
    imports: [DatabaseModule, MongooseModule, EmailModule],
    controllers: [AdminDashboardController],
    providers: [AdminDashboardService],
})
export class AdminModule {}
