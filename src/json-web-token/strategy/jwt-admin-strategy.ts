import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import {
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtAccessTokenPayload } from '../types/jwt-access-token-payload';
import { UserType } from 'src/common/enums/userType.enum';
import { RedisService } from 'src/redis/redis.service';

@Injectable()
export class JwtAdminStrategy extends PassportStrategy(Strategy, 'jwt-admin') {
    constructor(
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

        if (payload?.userType != UserType.SUPER_ADMIN) {
            throw new ForbiddenException();
        }

        // check session i black listed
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
