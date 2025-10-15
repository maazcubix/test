import { Body, Controller, Post, Req, Res, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtRefreshGuard } from 'src/common/guards/jwt-refresh-guard';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { SignInDto } from './dtos/sign-in.dto';
import { SignUpDto } from './dtos/sign-up.dto';
import { AuthService } from './auth.service';
import { Helpers } from 'src/common/utils/helper';
import { SocialLoginDto } from './dtos/socialLogin.dto';
import {
    ForgotPasswordDto,
    ResetPasswordDto,
    ValidateTokenResetPasswordDto,
} from './dtos/forget-reset-password.dto';
import { RefreshTokenDto } from './dtos/referesh.token.dto';
import { VerifyDto } from './dtos/verify.email.dto';
import { ThrottleEmailGuard } from 'src/common/utils/throttle';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService) {}

    @UseGuards(ThrottleEmailGuard)
    @Post('/signUp')
    async signUp(@Body() body: SignUpDto, @Res() response: Response) {
        Helpers.httpReqHandler(
            response,
            'Verification email sent. Please verify your email to continue.',
            () => {
                return this.authService.signUp(body);
            },
        );
    }

    @UseGuards(ThrottleEmailGuard)
    @Post('/verify-email')
    async verifySignupToken(@Body() dto: VerifyDto, @Res() response: Response) {
        Helpers.httpReqHandler(response, 'Email Verified SuccessFully', () => {
            return this.authService.verifySignupToken(dto.token);
        });
    }

    @UseGuards(ThrottleEmailGuard)
    @Post('/verify-reset-password')
    async verifyResetPassToken(
        @Body() dto: ValidateTokenResetPasswordDto,
        @Res() response: Response,
    ) {
        Helpers.httpReqHandler(response, 'Verified SuccessFully', () => {
            return this.authService.validateTokenResetPassword(dto);
        });
    }

    @UseGuards(ThrottleEmailGuard)
    @Post('/signIn')
    async signIn(@Body() body: SignInDto, @Res() response: Response) {
        Helpers.httpReqHandler(response, 'Login Successfully', () => {
            return this.authService.signIn(body);
        });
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
    @SetMetadata('skipProfileCheck', true)
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthGuard)
    async logout(@GetUser() user: JwtUser, @Res() response: Response) {
        await Helpers.httpReqHandler(
            response,
            'Logged Out Successfully!',
            () => {
                return this.authService.logout(user);
            },
        );
    }

    @Post('social-login')
    async socialLogin(
        @Body() socialLoginDTO: SocialLoginDto,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'User LoggedIn successfully!',
            () => {
                return this.authService.socialLogin(socialLoginDTO);
            },
        );
    }

    @UseGuards(ThrottleEmailGuard)
    @Post('forgot-password')
    async forgotPassword(
        @Body() forgotPasswordDto: ForgotPasswordDto,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Email has been sent to an associated account!',
            () => {
                return this.authService.forgotPassword(forgotPasswordDto.email);
            },
        );
    }

    @Post('reset-password')
    async resetPassword(
        @Body() resetPasswordDto: ResetPasswordDto,
        @Res() response: Response,
    ) {
        await Helpers.httpReqHandler(
            response,
            'Password has been reset successfully! Please login with new password',
            () => {
                return this.authService.resetPasswordWithToken(
                    resetPasswordDto,
                );
            },
        );
    }
}
