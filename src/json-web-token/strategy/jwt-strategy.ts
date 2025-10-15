import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtAccessTokenPayload } from '../types/jwt-access-token-payload';
import { RedisService } from 'src/redis/redis.service';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
    constructor(
        // private datbaseService: DatabaseService,
        private redisService: RedisService,
        configService: ConfigService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: configService.get<string>('JWT_SECRET'),
        });
    }

    async validate(payload: JwtAccessTokenPayload) {
        if (!payload._id || !payload.sessionId) {
            throw new UnauthorizedException();
        }

        // check session i black listed
        const isSessionBlackedList =
            await this.redisService.checkSessionIsBlackListed(
                payload.sessionId,
            );

        if (isSessionBlackedList) {
            throw new UnauthorizedException();
        }
        // const user = await this.datbaseService.repositories.userModel.findById(
        //     payload._id,
        // );

        return payload;
    }
}
