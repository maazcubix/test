import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Transporter } from 'nodemailer';
import { DatabaseService } from 'src/database/database.service';
@Injectable()
export class EmailService {
    constructor(
        @Inject('MAIL_TRANSPORTER')
        private readonly mailTransporter: Transporter,
        private configService: ConfigService,
        private databaseService: DatabaseService,
    ) {}

    async sendVerificationEmail(email: string, verificationToken: string) {
        try {
            const verificationLink = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
            const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #e0e0e0; border-radius: 8px;">
    <h2 style="color: #333;">Verify Your Email</h2>
    <p style="font-size: 16px; color: #555;">
      Thank you for signing up! Please confirm your email address by clicking the button below.
    </p>
    <a href="${verificationLink}" style="display: inline-block; margin-top: 20px; padding: 12px 24px; background-color: #4a90e2; color: #ffffff; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Verify Email
    </a>
    <p style="font-size: 14px; color: #999; margin-top: 30px;">
      If you didn’t create an account, you can safely ignore this email.
    </p>
    </div>
    `;

            await this.mailTransporter.sendMail({
                to: email,
                from: this.configService.get<string>('SMTP_USERNAME'),
                subject: 'Verification Email',
                html: htmlContent,
            });
        } catch (e) {
            console.log('Failed to send Verification email:', e);
        }
    }

    async resetPasswordEmail(email: string, verificationToken: string) {
        try {
            const verificationLink = `${process.env.CLIENT_URL}/reset-password-email?token=${verificationToken}`;
            const htmlContent = `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #e0e0e0; border-radius: 8px;">
    <h2 style="color: #333;">Reset Your Password</h2>
    <p style="font-size: 16px; color: #555;">
      We received a request to reset your password. Click the button below to set a new one.
    </p>
    <a href="${verificationLink}" style="display: inline-block; margin-top: 20px; padding: 12px 24px; background-color: #e94e77; color: #ffffff; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Reset Password
    </a>
    <p style="font-size: 14px; color: #999; margin-top: 30px;">
      If you didn’t request a password reset, please ignore this email.
    </p>
  </div>
`;
            await this.mailTransporter.sendMail({
                to: email,
                from: this.configService.get<string>('SMTP_USERNAME'),
                subject: 'Reset Password Email',
                html: htmlContent,
            });
        } catch (e) {
            console.log('Failed to send Verification email:', e);
        }
    }
}
