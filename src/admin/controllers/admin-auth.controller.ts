import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminAuthService } from '../services/admin-auth.service';
import { SignInDto } from 'src/auth/dtos/sign-in.dto';
import { ThrottleEmailGuard } from 'src/common/utils/throttle';
import { Helpers } from 'src/common/utils/helper';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtAuthAdminGuard } from 'src/common/guards/jwt-auth-admin-guard';
import { AuthService } from 'src/auth/auth.service';
import { JwtRefreshGuard } from 'src/common/guards/jwt-refresh-guard';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { ChangePasswordDto } from 'src/auth/dtos/change-password.dto';
import { RefreshTokenDto } from 'src/auth/dtos/referesh.token.dto';

@ApiTags('Admin Auth')
@Controller('admin')
export class AdminAuthController {
    constructor(
        private readonly adminAuthService: AdminAuthService,
        private readonly authService: AuthService,
    ) {}

    @UseGuards(ThrottleEmailGuard)
    @Post('/sign-in')
    async signIn(@Body() body: SignInDto, @Res() res: Response) {
        Helpers.httpReqHandler(res, 'Login Successfully', () => {
            return this.adminAuthService.adminSignIn(body);
        });
    }
    @Post('change-password')
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthAdminGuard)
    async changePassword(
        @GetUser() user,
        @Body() changePasswordDto: ChangePasswordDto,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Password has been changed successfully!',
            () =>
                this.adminAuthService.changePassword(
                    user?._id,
                    changePasswordDto,
                ),
        );
    }

    @Post('/refresh-token')
    @UseGuards(JwtRefreshGuard)
    async refreshToken(
        @Body() body: RefreshTokenDto,
        @GetUser() user: JwtUser,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(response, 'Token Refreshed Successfully', () => {
            return this.authService.refreshToken(user);
        });
    }

    @Post('logout')
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthAdminGuard)
    async logout(
        @GetUser() user,
        @Req() request: Request,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Logged Out Successfully!',
            () => {
                this.authService.logout(user);
            },
        );
    }
}
