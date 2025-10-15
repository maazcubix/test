import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IRefreshToken } from 'src/common/types/auth.types';
import { Helpers } from 'src/common/utils/helper';
import { RedisClient } from './redis.provider';

@Injectable()
export class RedisService {
    /*
  constructor 
  */
    public constructor(
        @Inject('REDIS_CLIENT')
        private readonly client: RedisClient,
        private configService: ConfigService,
    ) {}

    // redis keys
    static keys = {
        // session keys
        BlackListSession: 'BlogAI:BlackListSession:',
        LockSession: 'BlogAI:LockSession:',
        RefreshToken: 'BlogAI:RefreshToken:',
        ValidHash: 'BlogAI:ValidHash:',
    };

    /*
  General Methods 
  */
    getClient() {
        return this.client;
    }

    ////////////////////////  lock method //////////////////////////////////////////
    async lockItemRedis(redisKey: string, lockTime: number) {
        const lockAcquired = await this.client.set(
            redisKey,
            1,
            'EX',
            lockTime,
            'NX',
        );
        return lockAcquired;
    }

    ////////////////////////  general methods //////////////////////////////////////////
    async set(key: string, value: string | number, expirationSeconds: number) {
        await this.client.set(key, value, 'EX', expirationSeconds);
    }

    async setWithoutExpire(key: string, value: string | number) {
        await this.client.set(key, value);
    }

    async get(key: string): Promise<string | null> {
        return await this.client.get(key);
    }

    async exists(key: string): Promise<boolean> {
        return (await this.client.exists(key)) == 1;
    }

    async delete(key: string) {
        await this.client.del(key);
    }

    async deleteMany(key: string[]) {
        await this.client.del(...key);
    }

    /*
  App Related methods
  */
    private getBlackedListSessionKey(sessionId: string) {
        return `${RedisService.keys.BlackListSession}${sessionId}`;
    }

    public lockSessionKey(sessionId: string) {
        return `${RedisService.keys.LockSession}${sessionId}`;
    }

    private getRefreshTokenKey(sessionId: string) {
        return `${RedisService.keys.RefreshToken}${sessionId}`;
    }

    private getValidHashKey(identifier: string) {
        console.log('IDENTIFIER', identifier);
        return `${RedisService.keys.ValidHash}${identifier}`;
    }

    async saveRefreshToken(sessionId: string, data: string) {
        const redisKey = this.getRefreshTokenKey(sessionId);

        await this.client.set(
            redisKey,
            data,
            'EX',
            this.configService.get<number>('REDIS_REFRESH_TOKEN_TIME'),
        );
    }

    async getRefreshToken(sessionId: string) {
        const redisKey = this.getRefreshTokenKey(sessionId);
        const refreshToken = await this.client.get(redisKey);
        if (refreshToken) {
            return JSON.parse(refreshToken) as IRefreshToken;
        }
        return null;
    }

    async checkSessionIsBlackListed(sessionId: string) {
        const redisKey = this.getBlackedListSessionKey(sessionId);

        const exists = (await this.client.exists(redisKey)) == 1;

        return exists;
    }

    async blackListSessionId(sessionId: string) {
        const redisKey = this.getBlackedListSessionKey(sessionId);

        await this.client.set(
            redisKey,
            1,
            'EX',
            this.configService.get<number>('REDIS_SESSION_EXPIRE_TIME'),
        );
    }

    async deleteSessionId(sessionId: string) {
        const redisKey = this.getBlackedListSessionKey(sessionId);

        await this.delete(redisKey);
    }

    async saveValidHash(hash: string, identifier: string, time: string) {
        const redisKey = this.getValidHashKey(identifier);
        console.log('REDIS KEY', redisKey);
        await this.client.set(
            redisKey,
            hash,
            'EX',
            Helpers.convertToSeconds(time),
        );
    }

    async getValidHash(identifier: string) {
        const redisKey = this.getValidHashKey(identifier);
        console.log('REDIS KEY', redisKey);
        return await this.client.get(redisKey);
    }

    async deleteValidHash(identifier: string) {
        const redisKey = this.getValidHashKey(identifier);

        await this.client.del(redisKey);
    }

    async getHash(identifier: string) {
        const rediskey = this.getValidHashKey(identifier);
        return rediskey;
    }
}
