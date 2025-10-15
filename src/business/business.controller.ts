import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { BusinessService } from './business.service';
import {
    CreateBusinessDto,
    OfferingDto,
    OfferingsDto,
    WordpressDto,
} from './dtos/business.onboarding.dto';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { UserDocument } from 'src/users/user.schema';
import { Helpers } from 'src/common/utils/helper';
import { ApiBearerAuth, ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { BlogScheduleDto } from './dtos/business.schedule.dto';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { isValidObjectId } from 'mongoose';
import { GetOfferingMetadataDto } from './dtos/business.getofferingmetadata.dto';
import { BlogService } from 'src/blog/blog.services';
import { SubscriptionGuard } from 'src/common/guards/subscription-guard';
import { BlogIntegrationDto } from './dtos/BusinessIntegration.dto';

@ApiTags('Business')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard, SubscriptionGuard)
@Controller('business')
export class BusinessController {
    constructor(private businessService: BusinessService) {}

    @Post()
    @SetMetadata('skipProfileCheck', true)
    async createBusiness(
        @GetUser() user: UserDocument,
        @Body() dto: CreateBusinessDto,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Onboarding has been completed successfully!',
            () => {
                return this.businessService.businessOnboarding(dto, user);
            },
        );
    }

    @Get(':businessId')
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @SetMetadata('skipProfileCheck', true)
    async getBusinessDetails(
        @GetUser() user: JwtUser,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Details Fetched!',
            () => {
                return this.businessService.viewBusinessDetails(
                    businessId,
                    user,
                );
            },
        );
    }

    @Get('/offerings/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async getBusinessOfferings(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Details Fetched!',
            () => {
                return this.businessService.getBusinessOfferings(
                    businessId,
                    user,
                );
            },
        );
    }

    @Get('/integrations/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async getBusinessIntegrations(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Integration Details Fetched!',
            () => {
                return this.businessService.getBusinessIntegration(
                    businessId,
                    user,
                );
            },
        );
    }

    @Get('/schedule/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async getBusinessSchedule(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Schedule Details Fetched!',
            () => {
                return this.businessService.getBusinessSchedule(
                    businessId,
                    user,
                );
            },
        );
    }

    @Get()
    @SetMetadata('skipProfileCheck', true)
    async getUserBusinessess(
        @GetUser() user: JwtUser,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Details Fetched!',
            () => {
                return this.businessService.fetchUserBusiness(user);
            },
        );
    }

    @Post('/getOfferings/:businessId?')
    @ApiParam({
        name: 'businessId',
        required: false,
    })
    @ApiBody({ type: GetOfferingMetadataDto })
    @SetMetadata('skipProfileCheck', true)
    async getOfferings(
        @GetUser() user: UserDocument,
        @Body() dto: GetOfferingMetadataDto,
        @Res() response: Response,
        @Param('businessId') businessId?: string,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Offerings has been fetched successfully!',
            async () => {
                console.log('link:', dto.link);

                // const business = await this.businessService.fetchUserBusiness({ _id: user._id.toString() });
                // if (!business.websiteUrl) {
                //     throw new BadRequestException('Website URL does not exist!');
                // }
                return this.businessService.getOfferingMetadata(
                    businessId,
                    dto.link,
                );
            },
        );
    }

    @Post('/offerings/:businessId?')
    @ApiParam({
        name: 'businessId',
        required: false,
    })
    @SetMetadata('skipProfileCheck', true)
    async addBusinessOfferings(
        @GetUser() user: UserDocument,
        @Body() dto: OfferingDto | OfferingDto[],
        @Res() response: Response,
        @Param('businessId') businessId?: string,
    ) {
        const businessIdSafe =
            businessId && isValidObjectId(businessId) ? businessId : undefined;
        await Helpers.httpReqHandler(
            response,
            'Business Offerings has been added successfully!',
            () => {
                return this.businessService.addBusinessOfferings(
                    businessIdSafe,
                    dto,
                    user,
                );
            },
        );
    }

    @Patch('/offerings/:businessId/:id')
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @ApiParam({
        name: 'id',
        required: true,
    })
    @SetMetadata('skipProfileCheck', true)
    async updateSingleOffering(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Param('id') id: string,
        @Body() dto: OfferingDto,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Item updated successfully!',
            () => {
                return this.businessService.updateOfferingById(
                    businessId,
                    id,
                    dto,
                );
            },
        );
    }

    @Delete('/offerings/:businessId/:id')
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @ApiParam({
        name: 'id',
        required: true,
    })
    @SetMetadata('skipProfileCheck', true)
    async deleteOffering(
        @GetUser() user: UserDocument,
        @Res() response: Response,
        @Param('businessId') businessId: string,
        @Param('id') id: string,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Item Deleted Successfully!',
            () => {
                return this.businessService.deleteOfferingsById(businessId, id);
            },
        );
    }

    @Patch('/integration/:businessId')
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @SetMetadata('skipProfileCheck', true)
    async addBlogIntegration(
        @GetUser() user: UserDocument,
        @Body() dto: BlogIntegrationDto,
        @Res() response: Response,
        @Param('businessId') businessId: string,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Business Integration details have been added successfully!',
            () => {
                return this.businessService.businessIntegration(
                    businessId,
                    user,
                    dto,
                );
            },
        );
    }

    @Post('/schedule/:businessId')
    @ApiParam({
        name: 'businessId',
        required: false,
    })
    @SetMetadata('skipProfileCheck', true)
    async addBusinessSchedule(
        @GetUser() user: UserDocument,
        @Body() dto: BlogScheduleDto,
        @Res() response: Response,
        @Param('businessId') businessId: string,
    ) {
        // const businessIdSafe =
        //     businessId && isValidObjectId(businessId) ? businessId : undefined;
        await Helpers.httpReqHandler(
            response,
            'Business blog schedule has been added successfully!',
            () => {
                return this.businessService.addBusinessSchedule(
                    businessId,
                    dto,
                    user,
                );
            },
        );
    }

    // @Patch('/schedule/:businessId')
    // @ApiParam({ name: 'businessId', required: true })
    // async updateBusinessSchedule(
    //     @GetUser() user: UserDocument,
    //     @Body() dto: BlogScheduleDto,
    //     @Res() response: Response,
    //     @Param('businessId') businessId: string,
    // ) {
    //     await Helpers.httpReqHandler(response, 'Schedule updated!', () => {
    //         return this.businessService.updateBusinessSchedule(
    //             businessId,
    //             dto,
    //             user,
    //         );
    //     });
    // }

    @Post('save/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({ name: 'businessId', required: true })
    async saveBusinessSettings(
        @GetUser() user: UserDocument,
        @Res() response: Response,
        @Param('businessId') businessId: string,
    ) {
        await Helpers.httpReqHandler(response, 'Saved Successfully!', () => {
            return this.businessService.saveBusinessSettings(businessId, user);
        });
    }

    @Post('/disconnectWordpress/:businessId')
    @UseGuards(JwtAuthGuard)
    async disconnectWordpress(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'WordPress has been disconnected successfully!',
            () => {
                return this.businessService.disConnectWordpress(
                    businessId,
                    user,
                );
            },
        );
    }
}
