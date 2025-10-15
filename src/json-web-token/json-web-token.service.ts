import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JwtAccessTokenDataPayload } from './types/jwt-access-token-data-payload';
import { TokenDataType } from './types/token-data.type';

@Injectable()
export class JsonWebTokenService {
    constructor(
        private readonly jwtService: JwtService,
        private configService: ConfigService,
    ) {}

    async getSessionTokensData(
        payload: JwtAccessTokenDataPayload,
    ): Promise<TokenDataType> {
        try {
            const { sessionId, hash, userType, _id, isOnboarded, payment } =
                payload;
            // console.log('payload', payload);
            // generate access and refresh tokens
            const [accessToken, refreshToken] = await Promise.all([
                this.generateToken(
                    {
                        _id,
                        sessionId,
                        userType,
                        isOnboarded,
                        payment,
                    },
                    this.configService.getOrThrow('JWT_SECRET'),
                    this.configService.getOrThrow(
                        'JWT_ACCESS_TOKEN_EXPIRES_IN',
                    ),
                ),
                this.generateToken(
                    {
                        sessionId,
                        hash,
                    },
                    this.configService.getOrThrow('JWT_SECRET'),
                    this.configService.getOrThrow(
                        'JWT_REFRESH_TOKEN_EXPIRES_IN',
                    ),
                ),
            ]);

            // return access and refresh tokens
            return {
                accessToken,
                refreshToken,
            };
        } catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async verifyToken<T extends object>(
        token: string,
        secret: string,
        error: string = '',
    ) {
        try {
            console.log('BEFORE VERIFYING', token);
            const payload = await this.jwtService.verifyAsync<T>(token, {
                secret: secret,
            });
            console.log('PAYLOAD ?', payload);
            return payload;
        } catch (error) {
            console.log('JWT Verification Error ', error);
            throw new BadRequestException(error ?? error.message);
        }
    }

    async generateToken<T extends object>(
        payload: T,
        secret: string,
        expiresIn: string,
    ) {
        try {
            // generate token
            const token = await this.jwtService.signAsync(payload, {
                secret: secret,
                expiresIn: expiresIn,
            });

            // send token
            return token;
        } catch (error) {
            throw new BadRequestException(error.message);
        }
    }
}
