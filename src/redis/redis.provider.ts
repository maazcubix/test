import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export type RedisClient = Redis;

export const redisProvider: Provider = {
    provide: 'REDIS_CLIENT',
    useFactory: (configService: ConfigService): RedisClient => {
        const redisUrl = configService.get<string>('REDIS_URL');
        console.log('Connecting to Redis at:', redisUrl);

        const redis = new Redis(redisUrl, {
            retryStrategy(times) {
                return Math.min(times * 50, 2000);
            },
        });

        redis.on('error', (err) => {
            console.error('Redis error:', err);
        });
        redis.on('connect', () => {
            console.log('Connected to Redis');
        });
        redis.on('ready', () => {
            console.log('Redis is ready');
        });

        return redis;
    },
    inject: [ConfigService],
};
