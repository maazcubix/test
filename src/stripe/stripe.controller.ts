import {
    Controller,
    Get,
    Headers,
    Param,
    Post,
    RawBodyRequest,
    Req,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { StripeService } from './stripe.service';
import { Helpers } from 'src/common/utils/helper';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('stripe')
@SkipThrottle()

export class StripeController {
    constructor(private readonly stripeService: StripeService) {}

    @Get('session-status/:sessionId')
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthGuard)
    @SetMetadata('skipProfileCheck', true)
    async verifySessionStatus(
        @GetUser() user: JwtUser,
        @Param('sessionId') sessionId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Session Status Fetched Successfully',
            () => {
                return this.stripeService.checkStripeSession(sessionId);
            },
        );
    }

    @Post('billing-link')
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthGuard)
    async createBillingPortalSession(
        @GetUser() user: JwtUser,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Billing Portal Session Created Successfully',
            () => {
                return this.stripeService.createBillingPortalSession(user._id);
            },
        );
    }

    @Post('webhook')
    async handleStripeWebhook(
        @Headers('stripe-signature') signature: string,
        @Req() req: RawBodyRequest<Request>,
    ) {
        return await this.stripeService.handleStripeWebhook(
            req.rawBody,
            signature,
        );
    }

    // @Get('price/list')
    // async getPrices(@Res() response: Response) {
    //     Helpers.httpReqHandler(response, 'Prices Fetched Successfully', () => {
    //         return this.stripeService.getPrices();
    //     });
    // }

    // @Get('product/list')
    // async getProducts(@Res() response: Response) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Products Fetched Successfully',
    //         () => {
    //             return this.stripeService.getProducts();
    //         },
    //     );
    // }

    // @Get('customer/list')
    // async getCustomers(@Res() response: Response) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Customers Fetched Successfully',
    //         () => {
    //             return this.stripeService.getCustomers();
    //         },
    //     );
    // }

    // @Post('create-payment-intent')
    // async createPaymentIntent(
    //     @Body() body: CreatePaymentIntentDto,
    //     @Res() response: Response,
    // ) {
    //     const { amount, currency } = body;
    //     Helpers.httpReqHandler(
    //         response,
    //         'Payment Intent Created Successfully',
    //         () => {
    //             return this.stripeService.createPaymentIntent(amount, currency);
    //         },
    //     );
    // }

    // @Post('subscription')
    // async createSubscription(
    //     @Body() body: CreateSubscriptionDto,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Subscription Created Successfully',
    //         () => {
    //             return this.stripeService.createSubscription(body);
    //         },
    //     );
    // }

    // @Post('product')
    // async createProduct(
    //     @Body() body: CreateProductDto,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(response, 'Product Created Successfully', () => {
    //         return this.stripeService.createProduct(body);
    //     });
    // }

    // @Post('refund')
    // async refundPayment(
    //     @Body() body: RefundPaymentDto,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Refund Processed Successfully',
    //         () => {
    //             return this.stripeService.refundPayment(body.paymentIntentId);
    //         },
    //     );
    // }

    // @Post('payment-link')
    // @ApiBearerAuth('accessToken')
    // @UseGuards(JwtAuthGuard)
    // async createPaymentLink(
    //     @GetUser() user: JwtUser,
    //     @Body() body: CreatePaymentLinkDto,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Payment Link Created Successfully',
    //         () => {
    //             return this.stripeService.createPaymentLink(body, user);
    //         },
    //     );
    // }

    // @Get('subscription-status/:subscriptionId')
    // async getSubscriptionStatus(
    //     @Param('subscriptionId') subscriptionId: string,
    //     @Res() response: Response,
    // ) {
    //     Helpers.httpReqHandler(
    //         response,
    //         'Subscription Status Fetch Successfully',
    //         () => {
    //             return this.stripeService.getSubscriptionStatus(subscriptionId);
    //         },
    //     );
    // }

    // @Get('balance')
    // async getBalance(@Res() response: Response) {
    //     Helpers.httpReqHandler(response, 'Balance Fetched Successfully', () => {
    //         return this.stripeService.getBalance();
    //     });
    // }
}
