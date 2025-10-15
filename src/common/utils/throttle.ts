import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerStorage } from '@nestjs/throttler';
import { Request } from 'express';
import { Reflector } from '@nestjs/core';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';

@Injectable()
export class ThrottleUserActionGuard extends ThrottlerGuard {
    constructor(_, storageService: ThrottlerStorage, reflector: Reflector) {
        const newOptions = [
            {
                name: 'short',
                limit: Number(process.env.THROTTLE_LIMIT_SHORT_AUTH),
                ttl: Number(process.env.THROTTLE_SHORT_AUTH),
            },
            {
                name: 'long',
                limit: Number(process.env.THROTTLE_LIMIT_AUTH),
                ttl: Number(process.env.THROTTLE_TTL_AUTH),
            },
        ];

        super(newOptions, storageService, reflector);
    }

    protected getErrorMessage(): Promise<string> {
        return Promise.resolve(
            `You're sending requests too quickly. Please wait a moment and try again.`,
        );
    }

    getTracker(req: any): any {
        const user = req.user as JwtUser;
        return user._id.toString();
    }
}

@Injectable()
export class ThrottleEmailGuard extends ThrottlerGuard {
    constructor(_, storageService: ThrottlerStorage, reflector: Reflector) {
        const newOptions = [
            {
                name: 'short',
                limit: Number(process.env.THROTTLE_LIMIT_SHORT_AUTH),
                ttl: Number(process.env.THROTTLE_SHORT_AUTH),
            },
            {
                name: 'long',
                limit: Number(process.env.THROTTLE_LIMIT_AUTH),
                ttl: Number(process.env.THROTTLE_TTL_AUTH),
            },
        ];

        super(newOptions, storageService, reflector);
    }

    protected getErrorMessage(): Promise<string> {
        return Promise.resolve(
            `You're sending requests too quickly. Please wait a moment and try again.`,
        );
    }

    getTracker(req: Request) {
        const email = req.body.email;
        return email;
    }
}
