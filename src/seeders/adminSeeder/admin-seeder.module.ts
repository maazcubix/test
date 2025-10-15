import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseModule } from 'src/database/database.module';
import { AdminSeederService } from './admin-seeder.service';

@Module({
    imports: [DatabaseModule, MongooseModule],
    providers: [AdminSeederService],
    exports: [AdminSeederService],
})
export class AdminSeederModule {}
