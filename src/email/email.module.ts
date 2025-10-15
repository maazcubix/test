import { Module, forwardRef } from '@nestjs/common';
import { EmailService } from './email.service';
import { EmailController } from './email.controller';
import { AppService } from 'src/app.service';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { AuthModule } from 'src/auth/auth.module';
@Module({
    imports: [forwardRef(() => AuthModule)],
    providers: [
        {
            provide: 'MAIL_TRANSPORTER',
            useFactory: (configService: ConfigService) => {
                return nodemailer.createTransport({
                    host: configService.get<string>('SMTP_HOST'),
                    port: configService.get<number>('SMTP_PORT'),
                    secure: false,
                    auth: {
                        user: configService.get<string>('SMTP_USERNAME'),
                        pass: configService.get<string>('SMTP_PASSWORD'),
                    },
                });
            },
            inject: [ConfigService],
        },
        EmailService,
        AppService,
    ],
    controllers: [EmailController],
    exports: [EmailService],
})
export class EmailModule {}
