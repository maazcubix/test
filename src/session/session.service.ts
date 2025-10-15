import { Injectable } from '@nestjs/common';
import { randomStringGenerator } from '@nestjs/common/utils/random-string-generator.util';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';

import { UserType } from 'src/common/enums/userType.enum';
import { RedisService } from 'src/redis/redis.service';
import { SessionDocument } from './session.schema';

const crypto = require('crypto');

@Injectable()
export class SessionService {
    constructor(
        private databaseService: DatabaseService,
        private configService: ConfigService,
        private redisService: RedisService,
    ) {}

    generateHash() {
        // generate hash
        const hash = crypto
            .createHash('sha256')
            .update('sdsd')
            .update(randomStringGenerator())
            .digest('hex');
        return hash;
    }

    async generateSession(
        userId: Types.ObjectId,
        userType: UserType = UserType.ADMIN,
    ) {
        // user type
        const isAdmin = userType == UserType.SUPER_ADMIN;

        // get old sessions
        const oldSessions = await this.databaseService.repositories.sessionModel
            .find(
                {
                    userId: userId,
                },
                { _id: 1 },
            )
            .sort({ _id: 1 })
            .lean();

        // check session limit and remove the session
        const oldSessionCount = oldSessions.length;
        const countKey = isAdmin
            ? 'MAX_SESSION_ALLOWED_SUPER_ADMIN'
            : 'MAX_SESSION_ALLOWED_ADMIN';
        const maxSessionAllowed = this.configService.get<number>(countKey) || 1;

        if (oldSessionCount == maxSessionAllowed) {
            await this.deleteSession(oldSessions[0]._id);
        }

        // generate hash
        const hash = this.generateHash();

        // create new session
        const session =
            await this.databaseService.repositories.sessionModel.create({
                userId: userId,
                hash,
            });

        // return session
        return session;
    }

    async deleteSession(sessionId: Types.ObjectId | string) {
        await this.databaseService.repositories.sessionModel.deleteOne({
            _id: sessionId,
        });

        await this.redisService.blackListSessionId(sessionId.toString());
    }

    async findById(sessionId: Types.ObjectId | string) {
        return await this.databaseService.repositories.sessionModel.findById(
            sessionId,
        );
    }

    async updateSession(session: SessionDocument) {
        // generate hash
        const hash = this.generateHash();

        // save session
        session.hash = hash;
        await session.save();
    }
}
