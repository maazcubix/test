import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtRefreshTokenPayload } from '../types/jwt-refresh-token-payload';
import { RedisService } from 'src/redis/redis.service';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
    Strategy,
    'jwt-refresh',
) {
    constructor(
        private redisService: RedisService,
        configService: ConfigService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
            secretOrKey: configService.get<string>('JWT_SECRET'),
        });
    }

    async validate(payload: JwtRefreshTokenPayload) {
        if (!payload.sessionId || !payload.hash) {
            throw new UnauthorizedException();
        }

        //  check session i black listed
        const isSessionBlackedList =
            await this.redisService.checkSessionIsBlackListed(
                payload.sessionId,
            );
        if (isSessionBlackedList) {
            throw new UnauthorizedException();
        }

        return payload;
    }
}
