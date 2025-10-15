import {
    Body,
    Controller,
    Get,
    Param,
    Patch,
    Post,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { Helpers } from 'src/common/utils/helper';
import { DatabaseService } from 'src/database/database.service';
import { UserDocument } from 'src/users/user.schema';
import { AuthorsService } from './authors.service';
import { AddAuthorsDto, UpdateAuthorsDto } from './dtos/add.authors.dto';
import { ApiBearerAuth, ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { SubscriptionGuard } from 'src/common/guards/subscription-guard';

@Controller('authors')
@ApiTags('Authors')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard, SubscriptionGuard)
export class AuthorsController {
    constructor(private authorService: AuthorsService) {}

    @Get('/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async listAuthors(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Authors fetched Successfully!',
            () => {
                return this.authorService.fetchAuthors(businessId, user);
            },
        );
    }

    @Post('/:businessId')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async addAuthor(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Body() dto: AddAuthorsDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Author has been added Successfully!',
            () => {
                return this.authorService.addNewAuthor(businessId, dto, user);
            },
        );
    }

    @Patch('/:businessId/:id')
    @SetMetadata('skipProfileCheck', true)
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    @ApiParam({
        name: 'id',
        required: true,
    })
    async updateAuthor(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Param('id') id: string,
        @Body() dto: UpdateAuthorsDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Author has been updated Successfully!',
            () => {
                return this.authorService.updateAuthor(
                    businessId,
                    id,
                    dto,
                    user,
                );
            },
        );
    }

    @Get('/default/:businessId')
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async getDefaultAuthor(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(
            response,
            'Default Author Fetched Successfully!',
            () => {
                return this.authorService.getDefaultAuthor(businessId, user);
            },
        );
    }

    @Post('sync/:businessId')
    @ApiParam({
        name: 'businessId',
        required: true,
    })
    async syncAuthors(
        @GetUser() user: UserDocument,
        @Param('businessId') businessId: string,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(response, 'Authors synced Successfully!', () => {
            return this.authorService.syncAuthorsByProvider(businessId, user);
        });
    }
}
