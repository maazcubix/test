import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';

import { AuthController } from './auth.controller';
import { JsonWebTokenModule } from 'src/json-web-token/json-web-token.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { SessionModule } from 'src/session/session.module';
import { EmailModule } from 'src/email/email.module';
import { UsersModule } from 'src/users/users.module';
import { AuthSocialLoginVerificationService } from './auth.social.login.verfication.service';

@Module({
    imports: [
        JsonWebTokenModule,
        ThrottlerModule,
        SessionModule,
        EmailModule,
        UsersModule,
    ],
    providers: [AuthService, AuthSocialLoginVerificationService],
    controllers: [AuthController],
    exports: [AuthService], // 👈 important
})
export class AuthModule {}
