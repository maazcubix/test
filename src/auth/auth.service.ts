import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { JwtForgotPasswordTokenPayload } from 'src/json-web-token/types/jwt-forgot-password-token-payload';
import { JwtVerifyEmailTokenPayload } from 'src/json-web-token/types/jwt-verify-email-token-payload';
import { JsonWebTokenService } from 'src/json-web-token/json-web-token.service';
import { TokenDataType } from 'src/json-web-token/types/token-data.type';
import { SocialLoginType } from 'src/common/enums/socialLoginTypes.enum';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { DatabaseService } from 'src/database/database.service';
import { ISocialLoginData } from 'src/common/types/auth.types';
import { EmailService } from 'src/email/email.service';
import { RedisService } from 'src/redis/redis.service';
import { SignInDto } from './dtos/sign-in.dto';
import { SignUpDto } from './dtos/sign-up.dto';
import { Helpers } from 'src/common/utils/helper';
import { UsersService } from 'src/users/users.service';
import { SignupType } from 'src/common/enums/signupType.enum';
import { AuthSocialLoginVerificationService } from './auth.social.login.verfication.service';
import { SessionService } from 'src/session/session.service';
import { JwtHashType } from 'src/common/enums/jwtHashType.enum';
import {
    ResetPasswordDto,
    ValidateTokenResetPasswordDto,
} from './dtos/forget-reset-password.dto';
import { SocialLoginDto } from './dtos/socialLogin.dto';
import { UserDocument } from 'src/users/user.schema';
import { VerificationType } from 'src/common/enums/verify.enum';
import {
    SubscriptionFeature,
    SubscriptionPlanEnum,
} from 'src/stripe/utils/subscription-plans';
import { Types } from 'mongoose';
@Injectable()
export class AuthService {
    constructor(
        private jsonWebTokenService: JsonWebTokenService,
        private databaseService: DatabaseService,
        private configService: ConfigService,
        private userService: UsersService,
        private sessionService: SessionService,
        private redisService: RedisService,
        private readonly authSLVerifyService: AuthSocialLoginVerificationService,
        private readonly emailService: EmailService,
    ) {}

    async signUp(signUpDto: SignUpDto) {
        const { firstName, lastName, email, password } = signUpDto;

        const user = await this.databaseService.repositories.userModel.findOne({
            email,
        });

        // check user exists and is verified
        if (user && user.isEmailVerified) {
            throw new BadRequestException(
                'User with this email already exists and verified.',
            );
        }

        const hashedPassword = await Helpers.hashPassword(password);

        // create/update new user
        const newUser =
            await this.databaseService.repositories.userModel.findOneAndUpdate(
                { email, signupType: SignupType.EMAIL },
                {
                    email,
                    password: hashedPassword,
                    firstName,
                    lastName,
                    signupType: SignupType.EMAIL,
                },
                { upsert: true, new: true },
            );

        const hash = this.sessionService.generateHash();
        const generateTokenVerificationEmail =
            await this.jsonWebTokenService.generateToken(
                { _id: newUser._id, hash },
                this.configService.getOrThrow('JWT_SECRET'),
                this.configService.getOrThrow(
                    'JWT_VERIFY_EMAIL_TOKEN_EXPIRES_IN',
                ),
            );

        // Send verification email
        await this.emailService.sendVerificationEmail(
            newUser.email,
            generateTokenVerificationEmail,
        );

        // save to valid hash list
        await this.redisService.saveValidHash(
            hash,
            `${newUser._id.toString()}_${JwtHashType.SIGN_UP}`,
            this.configService.get('JWT_VERIFY_EMAIL_TOKEN_EXPIRES_IN'),
        );

        return {};
    }

    // async verifyToken(verifyToken: VerifyEmailDto) {
    //     const { token, type } = verifyToken;

    //     const payload = await this.validateTokenAndHash<
    //         JwtVerifyEmailTokenPayload | JwtForgotPasswordTokenPayload
    //     >(token, type);

    //     const user = await this.databaseService.repositories.userModel.findById(
    //         payload._id,
    //     );
    //     if (!user) throw new NotFoundException('User not found');

    //     if (type === VerificationType.SIGNUP) {
    //         user.isEmailVerified = true;
    //         await user.save();

    //         await this.redisService.delete(
    //             `${payload._id}_${JwtHashType.SIGN_UP}`,
    //         );
    //         return await this.generateSessionForLoginUser(user);
    //     }

    //     return {
    //         message: 'Password reset token verified',
    //         userId: payload._id,
    //     };
    // }

    async validateTokenResetPassword(
        validateTokenResetPasswordDto: ValidateTokenResetPasswordDto,
    ) {
        const { token } = validateTokenResetPasswordDto;

        const { _id, email, hash } =
            await this.validateTokenAndHash<JwtForgotPasswordTokenPayload>(
                token,
                VerificationType.RESET_PASSWORD,
            );

        return { _id, email, hash };
    }

    async signIn(signInDto: SignInDto) {
        const { email, password } = signInDto;

        const user = await this.databaseService.repositories.userModel
            .findOne({
                email,
                signupType: SignupType.EMAIL,
            })
            .select('+password');

        if (!user) {
            throw new UnauthorizedException('Invalid Credentials');
        }

        const isPasswordValid = await Helpers.verifyPassword(
            user!.password,
            password,
        );
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid Credentials');
        }

        if (user.isBlocked) {
            throw new ForbiddenException(
                'Your Account has been blocked by Admin!',
            );
        }

        if (!user.isEmailVerified) {
            throw new ForbiddenException(
                'Account is not verified. Please verify your email.',
            );
        }

        return await this.generateSessionForLoginUser(user, user?.isOnboarded);
    }

    async generateSessionForLoginUser(
        user: UserDocument,
        isOnboarded?: boolean,
    ) {
        let userDoc;
        // if (isOnboarded) {
        //     await this.databaseService.repositories.sessionModel.deleteMany({
        //         userId: user?._id,
        //     });
        // }
        // create session
        const session = await this.sessionService.generateSession(user._id);

        // generate access tokens and refresh tokens
        const tokensGenerated =
            await this.jsonWebTokenService.getSessionTokensData({
                _id: user._id.toString(),
                sessionId: session._id.toString(),
                hash: session.hash,
                userType: user.userType,
                isOnboarded: isOnboarded ?? false,
                payment: user.subscription?.subscriptionEndDate,
            });
        userDoc = await this.databaseService.repositories.userModel.findById(
            user?._id,
        );
        // if (
        //     !userDoc?.subscription?.isSubscriptionActive &&
        //     !userDoc?.subscription?.subscriptionPlanId
        // ) {
        //     const freeTierPlan =
        //         await this.databaseService.repositories.subscriptionPlanModel.findOne(
        //             {
        //                 planName: SubscriptionPlanEnum.FREE,
        //             },
        //         );
        //     userDoc =
        //         await this.databaseService.repositories.userModel.findByIdAndUpdate(
        //             user._id,
        //             {
        //                 $set: {
        //                     'subscription.isSubscriptionActive': true,
        //                     'subscription.subscriptionPlanId': freeTierPlan._id,
        //                     'subscription.totalBlogsCredits':
        //                         freeTierPlan.features.get(
        //                             SubscriptionFeature.BLOG_CREDITS_PER_MONTH,
        //                         ),
        //                     'subscription.blogPostCountPerWeek':
        //                         freeTierPlan.features.get(
        //                             SubscriptionFeature.BLOG_POST_COUNT,
        //                         ),
        //                     'subscription.blogCreditsUsed': 0,
        //                 },
        //             },
        //             { new: true },
        //         );
        // }
        const business =
            await this.databaseService.repositories.businessModel.findOne({
                userId: userDoc?._id,
            });
        if (!business) {
            try {
                const newBusiness =
                    await this.databaseService.repositories.businessModel.create(
                        {
                            _id: new Types.ObjectId(),
                            userId: userDoc._id,
                        },
                    );

                userDoc.businessId = newBusiness._id as Types.ObjectId;
                await userDoc.save();
            } catch (error) {
                console.log(error);
                throw new BadRequestException('Some thing went wrong');
            }
        }

        // serialize user
        const result = {
            ...this.serializeUser(userDoc, tokensGenerated),
            provider: business?.blogIntegration?.provider ?? null,
        };
        return result;
    }

    async refreshToken(user: JwtUser) {
        const lockAcquired = await this.redisService.lockItemRedis(
            this.redisService.lockSessionKey(user.sessionId),
            this.configService.get<number>('REDIS_LOCK_SESSION_TIME'),
        );

        if (lockAcquired) {
            // Check if a refresh token in redis
            const existingRefreshToken =
                await this.redisService.getRefreshToken(user.sessionId);

            // we have existing refresh token
            if (existingRefreshToken) {
                return existingRefreshToken;
            }

            // get session
            const session = await this.sessionService.findById(user.sessionId);

            // check session is valid
            if (!session) {
                throw new UnauthorizedException();
            }

            // check hash is same
            if (session.hash !== user.hash) {
                throw new UnauthorizedException();
            }

            const userSession =
                await this.databaseService.repositories.userModel.findById(
                    session.userId,
                );

            if (!userSession) {
                throw new UnauthorizedException();
            }

            // update session with new hash
            await this.sessionService.updateSession(session);

            // generate access tokens and refresh tokens
            const tokensGenerated =
                await this.jsonWebTokenService.getSessionTokensData({
                    _id: userSession._id.toString(),
                    sessionId: session._id.toString(),
                    isOnboarded: userSession.isOnboarded ?? false,
                    hash: session.hash,
                    userType: userSession.userType,
                    payment: userSession.subscription?.subscriptionEndDate,
                });

            // save refresh token data in redis
            const refreshTokenData = JSON.stringify(tokensGenerated);
            await this.redisService.saveRefreshToken(
                user.sessionId,
                refreshTokenData,
            );

            // return tokens
            return tokensGenerated;
        } else {
            // wait until refresh token are generated
            const tokensGenerated = await this.checkRefreshTokenDuringLock(
                user.sessionId,
            );
            if (!tokensGenerated) {
                throw new UnauthorizedException();
            }

            return tokensGenerated;
        }
    }

    async logout(user: JwtUser) {
        const { sessionId } = user;

        // delete old session if exists
        if (sessionId) {
            await this.sessionService.deleteSession(sessionId);
        }
    }

    async forgotPassword(identifier: string) {
        // find user exists with email and user is verified
        const user = await this.databaseService.repositories.userModel.findOne({
            email: identifier,
            isEmailVerified: true,
            signupType: SignupType.EMAIL,
        });

        if (!user) {
            throw new BadRequestException(
                'User with this account does not exist',
            );
        }

        // save to valid hash list
        const hash = this.sessionService.generateHash();

        // generate tokens for forgot password
        const generateTokenForgotPassword =
            await this.jsonWebTokenService.generateToken(
                { _id: user._id, email: user.email, hash },
                this.configService.getOrThrow('JWT_SECRET'),
                this.configService.getOrThrow(
                    'JWT_FORGOT_PASSWORD_TOKEN_EXPIRES_IN',
                ),
            );

        // Send reset password email with the token (Implement email service)
        await this.emailService.resetPasswordEmail(
            user.email,
            generateTokenForgotPassword,
        );

        console.log(
            `generateTokenForgotPassword:`,
            generateTokenForgotPassword,
        );

        await this.redisService.saveValidHash(
            hash,
            `${user._id.toString()}_${JwtHashType.FORGOT_PASSWORD}`,
            this.configService.get('JWT_FORGOT_PASSWORD_TOKEN_EXPIRES_IN'),
        );

        return {};
    }

    async resetPasswordWithToken(resetPasswordDto: ResetPasswordDto) {
        // get data dto
        const { token, newPassword } = resetPasswordDto;

        const { email, _id } = await this.validateTokenResetPassword({
            token,
        });

        // find user
        const user = await this.databaseService.repositories.userModel
            .findOne({
                email: email,
                signupType: SignupType.EMAIL,
                _id,
            })
            .select('+password');

        if (!user) {
            throw new BadRequestException('Invalid or expired token.');
        }

        // hash new password
        const hashedPassword = await Helpers.hashPassword(newPassword);

        // Check if the new password is the same as the old password
        if (user.password == hashedPassword) {
            throw new BadRequestException(
                'New password cannot be the same as the current password.',
            );
        }

        // Update the user's password and clear the reset token
        await this.databaseService.repositories.userModel.updateOne(
            { _id: user._id },
            {
                $set: {
                    password: hashedPassword,
                },
            },
        );

        // reset value in redis
        await this.redisService.deleteValidHash(
            `${_id.toString()}_${JwtHashType.FORGOT_PASSWORD}`,
        );

        return {};
    }
    async verifySignupToken(token: string) {
        const payload =
            await this.validateTokenAndHash<JwtVerifyEmailTokenPayload>(
                token,
                VerificationType.SIGNUP,
            );

        const user = await this.databaseService.repositories.userModel.findById(
            payload._id,
        );
        if (!user) throw new NotFoundException('User not found');

        user.isEmailVerified = true;
        await user.save();

        await this.redisService.delete(`${payload._id}_${JwtHashType.SIGN_UP}`);
        return this.generateSessionForLoginUser(user);
    }

    async validateTokenAndHash<T extends { _id: string; hash: string }>(
        token: string,
        type: VerificationType,
    ): Promise<T> {
        let payload: T;
        let redisKey: string;

        switch (type) {
            case VerificationType.RESET_PASSWORD:
                payload = await this.jsonWebTokenService.verifyToken<T>(
                    token,
                    this.configService.getOrThrow('JWT_SECRET'),
                    'Invalid or expired verification token',
                );
                redisKey = `${payload._id}_${JwtHashType.FORGOT_PASSWORD}`;
                break;

            case VerificationType.SIGNUP:
                payload = await this.jsonWebTokenService.verifyToken<T>(
                    token,
                    this.configService.getOrThrow('JWT_SECRET'),
                    'Invalid or expired verification link',
                );
                redisKey = `${payload._id}_${JwtHashType.SIGN_UP}`;
                break;

            default:
                throw new BadRequestException('Unsupported verification type');
        }

        const redisHashKey = await this.redisService.getHash(redisKey);
        const hashInRedis = await this.redisService.get(redisHashKey);
        if (!hashInRedis || hashInRedis !== payload.hash) {
            throw new NotFoundException('Invalid or expired verification link');
        }

        return payload;
    }

    async socialLogin(socialLoginDto: SocialLoginDto) {
        const { token_id, socialPlatform, useAccessToken } = socialLoginDto;

        const socialData: ISocialLoginData = {};
        switch (socialPlatform) {
            case SocialLoginType.GMAIL: {
                const token = useAccessToken
                    ? socialLoginDto.accessToken
                    : token_id;

                const { fullName, email, profileImage, socialId } =
                    await this.authSLVerifyService.googleVerification(
                        token,
                        useAccessToken,
                    );
                socialData.username = fullName;
                socialData.email = email;
                socialData.profilePicUrl = profileImage;
                socialData.socialId = socialId;
                console.log('Google login data:', socialData);
                break;
            }

            default:
                throw new BadRequestException('Invalid Platform Detected');
        }

        const user = await this.databaseService.repositories.userModel.findOne({
            socialId: socialData.socialId,
            signupType: SignupType.SOCIAL_LOGIN,
        });

        if (user) {
            // generate session for login user
            return await this.generateSessionForLoginUser(
                user,
                user?.isOnboarded,
            );
        }

        // Check if an account with the same email exists
        const userExistsWithEmail =
            await this.databaseService.repositories.userModel.findOne({
                email: socialData.email,
            });
        if (userExistsWithEmail) {
            throw new ConflictException(
                'Your email is already associated with a different account.',
            );
        }

        // create new user
        const newUser =
            await this.databaseService.repositories.userModel.create({
                socialId: socialData.socialId,
                signupType: SignupType.SOCIAL_LOGIN,
                email: socialData?.email ?? null,
                isEmailVerified: true,
            });

        // generate session for login user
        return await this.generateSessionForLoginUser(newUser);
    }

    serializeUser(user: UserDocument, tokenData: TokenDataType = null) {
        // get data from user
        const {
            _id,
            firstName,
            lastName,
            email,
            socialId,
            signupType,
            userType,
            isOnboarded,
            profilePicUrl,
            isEmailVerified,
            subscription,
            onboardingStep,
            businessId,
            postalCode,
        } = user.toJSON();

        return {
            _id,
            // correct syntax
            userName: firstName + ' ' + lastName || null,
            email,
            socialId,
            signupType,
            userType,
            isEmailVerified,
            profilePicUrl,
            isOnboarded,
            subscription,
            onboardingStep,
            businessId,
            postalCode,
            ...tokenData,
        };
    }

    async checkRefreshTokenDuringLock(sessionId: string) {
        let count = 0;
        return new Promise((resolve) => {
            const interval = setInterval(async () => {
                // Check if a refresh token in redis
                const existingRefreshToken =
                    await this.redisService.getRefreshToken(sessionId);

                // we have existing refresh token
                if (existingRefreshToken) {
                    clearInterval(interval);
                    return resolve(existingRefreshToken);
                }

                count++;

                // Stop the interval after 3 executions
                if (count >= 3) {
                    clearInterval(interval);
                    resolve(null);
                }
            }, 1000);
        });
    }
}
