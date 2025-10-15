import {
    Body,
    Controller,
    Delete,
    Get,
    Post,
    Put,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { GetUser } from '../common/decorators/get-user.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { Helpers } from 'src/common/utils/helper';
import { UsersService } from './users.service';
import { ChangePasswordDto } from 'src/auth/dtos/change-password.dto';
import { UpdateUserDto } from './dtos/update-user.dto';

@ApiTags('Users')
@Controller('users')
export class UsersController {
    constructor(private userService: UsersService) {}

    @Get('profile')
    @SetMetadata('skipProfileCheck', true)
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthGuard)
    async getUserProfile(@Res() response: Response, @GetUser() user: JwtUser) {
        Helpers.httpReqHandler(response, 'Profile Fetched Successfully', () => {
            return this.userService.getProfile(user);
        });
    }

    @Post('change-password')
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthGuard)
    async changePassword(
        @Res() response: Response,
        @GetUser() user: JwtUser,
        @Body() changePasswordDto: ChangePasswordDto,
    ) {
        Helpers.httpReqHandler(
            response,
            'Password Updated SuccessFully',
            () => {
                return this.userService.changePassword(changePasswordDto, user);
            },
        );
    }

    @Put('update-profile')
    @SetMetadata('skipProfileCheck', true)
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthGuard)
    async updateProfile(
        @Res() response: Response,
        @GetUser() user: JwtUser,
        @Body() updateProfileDto: UpdateUserDto,
    ) {
        Helpers.httpReqHandler(response, 'Profile Updated Successfully', () => {
            return this.userService.updateProfile(user, updateProfileDto);
        });
    }
}
