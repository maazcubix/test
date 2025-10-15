import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule, MongooseModuleFactoryOptions } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';

import { UploadModule } from './upload/upload.module';
import { JsonWebTokenModule } from './json-web-token/json-web-token.module';
import { DatabaseModule } from './database/database.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { RedisModule } from './redis/redis.module';
import { SessionModule } from './session/session.module';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerBehindProxyGuard } from './common/guards/ThrottlerBehindProxyGuard';
import { BusinessModule } from './business/business.module';
import { CountriesModule } from './countries/countries.module';
import { CitiesModule } from './cities/cities.module';
import { StatesModule } from './states/states.module';
import { KeywordsModule } from './keywords/keywords.module';
import { StripeModule } from './stripe/stripe.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { TitlesModule } from './titles/titles.module';
import { BlogModule } from './blog/blog.module';
import { QueueModule } from './queue/queue.module';
import { AuthorsModule } from './authors/authors.module';
import { SchedularModule } from './schedular/schedular.module';
import { CategoriesModule } from './categories/categories.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        BullModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: async (configService: ConfigService) => ({
                connection: {
                    url: configService.get<string>('REDIS_URL'),
                },
            }),
            inject: [ConfigService],
        }),
        StripeModule.forRootAsync(),
        ThrottlerModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => [
                {
                    name: 'short',
                    ttl: Number(config.get('THROTTLE_SHORT')),
                    limit: Number(config.get('THROTTLE_LIMIT_SHORT')),
                },
                {
                    name: 'long',
                    ttl: Number(config.get('THROTTLE_TTL')),
                    limit: Number(config.get('THROTTLE_TTL')),
                },
            ],
        }),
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

        JsonWebTokenModule,
        AuthModule,
        UsersModule,
        DatabaseModule,
        UploadModule,
        AdminModule,
        RedisModule,
        SessionModule,
        BusinessModule,
        CountriesModule,
        CitiesModule,
        StatesModule,
        KeywordsModule,
        SubscriptionModule,
        TitlesModule,
        BlogModule,
        QueueModule,
        AuthorsModule,
        SchedularModule,
        CategoriesModule,
    ],

    controllers: [AppController],
    providers: [
        AppService,
        { provide: APP_GUARD, useClass: ThrottlerBehindProxyGuard },
    ],
    exports: [],
})
export class AppModule {}
