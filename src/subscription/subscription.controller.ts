import {
    BadRequestException,
    Body,
    Controller,
    Get,
    Patch,
    Post,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { SubscriptionService } from './subscription.service';
import { Helpers } from 'src/common/utils/helper';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { CreateSubscriptionDto, UpgradeSubscriptionDto } from './dtos';

@Controller('subscription')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard)
export class SubscriptionController {
    constructor(private readonly subscriptionService: SubscriptionService) {}

    @Get('/list')
    @SetMetadata('skipProfileCheck', true)
    async getSubscriptions(
        @GetUser() user: JwtUser,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Subscription Packages Fetched Successfully',
            () => {
                return this.subscriptionService.getSubscriptions(user);
            },
        );
    }

    @Post('/create')
    @SetMetadata('skipProfileCheck', true)
    async createSubscription(
        @Body() body: CreateSubscriptionDto,
        @GetUser() user: JwtUser,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Subscribed to package Successfully',
            () => {
                return this.subscriptionService.createSubscription(body, user);
            },
        );
    }

    @Patch('/upgrade-plan')
    @SetMetadata('skipProfileCheck', true)
    async upgradeSubscriptionPlan(
        @Body() body: UpgradeSubscriptionDto,
        @GetUser() user: JwtUser,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Please wait a moment while your upgrade request is being processed.',
            () => {
                return this.subscriptionService.upgradeSubscriptionPlan(
                    body,
                    user,
                );
            },
        );
    }

    @Post('/toggle')
    @SetMetadata('skipProfileCheck', true)
    async toggleSubscription(
        @GetUser() user: JwtUser,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Subscription updated successfully.',
            async () => {
                const data =
                    await this.subscriptionService.toggleSubscription(user);
                return {
                    data: {},
                    extraParams: { message: data.message },
                };
            },
        );
    }
}
