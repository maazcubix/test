import {
    BadRequestException,
    Injectable,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { SignInDto } from 'src/auth/dtos/sign-in.dto';
import { DatabaseService } from 'src/database/database.service';
import { promisify } from 'util';
import { UserDocument } from 'src/users/user.schema';
import { scrypt as _scrypt } from 'crypto';
import { UserType } from 'src/common/enums/userType.enum';
import { Helpers } from 'src/common/utils/helper';
import { Types } from 'mongoose';
import { SessionService } from 'src/session/session.service';
import { JsonWebTokenService } from 'src/json-web-token/json-web-token.service';
import { TokenDataType } from 'src/json-web-token/types/token-data.type';
import { ChangePasswordDto } from 'src/auth/dtos/change-password.dto';
const scrypt = promisify(_scrypt);

@Injectable()
export class AdminAuthService {
    constructor(
        private jsonWebTokenService: JsonWebTokenService,
        private sessionService: SessionService,
        private databaseService: DatabaseService,
    ) {}

    async adminSignIn(dto: SignInDto) {
        const { email, password: unHashedPassword } = dto;
        console.log(email, unHashedPassword);

        const existingUser = await this.databaseService.repositories.userModel
            .findOne({
                email,
                userType: UserType.ADMIN,
            })
            .select('+password');

        if (!existingUser) {
            throw new NotFoundException('Invalid email or password');
        }

        console.log(`existingUser`, existingUser);

        const storedPassword = existingUser.password;

        const salt = storedPassword?.split('.')[0];

        const hash = (await scrypt(unHashedPassword, salt, 32)) as Buffer;
        const hashedPassword = `${salt}.${hash.toString('hex')}`;

        if (storedPassword !== hashedPassword) {
            throw new UnauthorizedException('Invalid email or password');
        }

        // create session
        const session = await this.sessionService.generateSession(
            existingUser._id,
            existingUser.userType,
        );

        // generate access tokens and refresh tokens
        const tokensGenerated =
            await this.jsonWebTokenService.getSessionTokensData({
                _id: existingUser._id.toString(),
                sessionId: session._id.toString(),
                hash: session.hash,
                userType: existingUser.userType,
            });

        // serialize user
        const result = this.serializeUser(existingUser, tokensGenerated);
        return result;
    }

    serializeUser(user: UserDocument, tokenData: TokenDataType) {
        const { _id, email, userName } = user.toJSON();

        const { accessToken, refreshToken } = tokenData;

        return {
            _id,
            userName,
            email,
            accessToken,
            refreshToken,
        };
    }

    async changePassword(
        userId: Types.ObjectId,
        changePassDto: ChangePasswordDto,
    ) {
        const user = await this.databaseService.repositories.userModel
            .findById(userId)
            .select('+password isEmailVerified')
            .exec();

        if (!user) {
            throw new UnauthorizedException('User not found');
        }
        const { oldPassword, newPassword } = changePassDto;
        if (!user) {
            throw new UnauthorizedException('User not found');
        }

        const isMatch = await Helpers.verifyPassword(
            user!.password,
            oldPassword,
        );
        if (!isMatch) {
            throw new UnauthorizedException('Old password is incorrect');
        }

        const hashedNewPassword = await Helpers.hashPassword(newPassword);
        user.password = hashedNewPassword;
        await user.save();
    }
}
