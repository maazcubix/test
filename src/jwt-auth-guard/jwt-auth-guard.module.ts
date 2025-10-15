import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from 'src/users/user.schema';
import { JsonWebTokenService } from './jwt-auth-guard.service';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
        JwtModule.registerAsync({
            useFactory: (configService: ConfigService): JwtModuleOptions => {
                return {
                    secret: configService.get<string>('JWT_SECRET'),
                    signOptions: {
                        expiresIn: configService.get<string>(
                            'JWT_TOKEN_EXPIRES_IN',
                        ),
                    },
                };
            },
            inject: [ConfigService],
        }),
    ],
    providers: [JsonWebTokenService],
    exports: [JsonWebTokenService],
})
export class JwtAuthGuardModule {}
