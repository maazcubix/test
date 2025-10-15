import {
    BadRequestException,
    forwardRef,
    Inject,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { randomBytes } from 'crypto';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { DatabaseService } from 'src/database/database.service';
import { AuthService } from 'src/auth/auth.service';
import { Helpers } from 'src/common/utils/helper';
import { ChangePasswordDto } from 'src/auth/dtos/change-password.dto';
import { Types } from 'mongoose';
import { UserDocument } from './user.schema';
import { SubscriptionPlanEnum } from 'src/stripe/utils/subscription-plans';
import { SubscriptionPlanDocument } from 'src/subscription/subscription.schema';
import { OnboardingSteps } from 'src/common/enums/onboardingSteps.enum';
import { UpdateUserDto } from './dtos/update-user.dto';
@Injectable()
export class UsersService {
    constructor(
        @Inject(forwardRef(() => AuthService))
        private authService: AuthService,
        private databaseService: DatabaseService,
    ) {}

    async getProfile(user: JwtUser) {
        const userInfo = await this.databaseService.repositories.userModel
            .findOne({ _id: user._id })
            .populate({
                strictPopulate: false,
                path: 'subscription.subscriptionPlanId',
                model: 'SubscriptionPlan',
            });

        if (!userInfo) {
            throw new BadRequestException('User does not exist.');
        }

        const { subscription } = userInfo;
        const subscriptionPlan =
            subscription?.subscriptionPlanId as unknown as SubscriptionPlanDocument;

        const canUpgrade = !(
            subscription?.isSubscriptionActive &&
            subscriptionPlan?.planName === SubscriptionPlanEnum.PREMIUM
        );
        const { blogIntegration } =
            await this.databaseService.repositories.businessModel
                .findById(userInfo.businessId)
                .select('blogIntegration.provider -_id');
        console.log(blogIntegration, 'the buusinessInfo');

        return {
            ...this.authService.serializeUser(userInfo),
            canUpgrade,
            provider: blogIntegration?.provider ?? null,
            // subscription: subscriptionPlan || null,
        };
    }

    async changePassword(changePasswordDto: ChangePasswordDto, user: JwtUser) {
        const { oldPassword, newPassword } = changePasswordDto;

        if (oldPassword == newPassword) {
            throw new BadRequestException(
                'Old and new password should not be same',
            );
        }

        const userDoc = await this.databaseService.repositories.userModel
            .findById(user._id)
            .select('+password')
            .exec();

        if (!user) {
            throw new UnauthorizedException('User not found');
        }

        const isMatch = await Helpers.verifyPassword(
            userDoc.password,
            oldPassword,
        );
        if (!isMatch) {
            throw new BadRequestException('Incorrect old password');
        }

        // Hash the new password and update the user's password
        const hashedNewPassword = await Helpers.hashPassword(newPassword);
        userDoc.password = hashedNewPassword;
        await userDoc.save();

        return {};
    }

    async setIsOnboardedFlag(user: UserDocument, isOnboarded: boolean) {
        console.log('Incoming isOnboarded=========>', isOnboarded);

        const updatedUser =
            await this.databaseService.repositories.userModel.findOneAndUpdate(
                { _id: new Types.ObjectId(user?._id) },
                {
                    $set: {
                        isOnboarded,
                        onboardingStep: null,
                    },
                },
                { new: true },
            );
        // if (updatedUser.modifiedCount === 0) {
        //     throw new BadRequestException(
        //         'Unable To update Onboarding Status!',
        //     );
        // }
        console.log('User==========>', user);

        return await this.authService.generateSessionForLoginUser(
            updatedUser,
            isOnboarded,
        );
    }

    // method for  update firstname and lastname
    async updateProfile(user: JwtUser, updateProfileDto: UpdateUserDto) {
        const { firstName, lastName } = updateProfileDto;

        const updatedUser =
            await this.databaseService.repositories.userModel.findOneAndUpdate(
                { _id: new Types.ObjectId(user._id) },
                {
                    $set: {
                        firstName,
                        lastName,
                    },
                },
                { new: true },
            );

        if (!updatedUser) {
            throw new BadRequestException('Unable to update profile');
        }

        return this.authService.serializeUser(updatedUser);
    }
}
