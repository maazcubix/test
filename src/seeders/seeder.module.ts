import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule, MongooseModuleFactoryOptions } from '@nestjs/mongoose';
import { AdminSeederModule } from './adminSeeder/admin-seeder.module';
import { PlanSeederModule } from './subscriptionProductSeeder/plan-seeder.module';
import { KeywordsGenerationSeederModule } from './keywordGenerationSeeder/keyword.seeder.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            useFactory: (
                configService: ConfigService,
            ): MongooseModuleFactoryOptions => {
                return {
                    uri: configService.get<string>('MONGO_URI'),
                };
            },
            inject: [ConfigService],
        }),
        AdminSeederModule,
        PlanSeederModule,
        KeywordsGenerationSeederModule,
    ],
})
export class SeederModule {}
