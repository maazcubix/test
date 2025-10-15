import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';
// forgot-password-otp.dto.ts
export class ForgotPasswordDto {
    @ApiProperty({
        description: 'A unique identifier for the user, such as an email',
        example: 'user@example.com',
    })
    @ApiProperty()
    @IsNotEmpty({
        message: 'Identifier email must be provided.',
    })
    @IsString()
    @Transform((e) => e.value.toLowerCase())
    email: string;
}

// reset-password-otp.dto.ts
export class ResetPasswordDto {
    @ApiProperty({
        description:
            'your reset password token which is a unique uuid with timer of 10 mins to reset your password in that duration',
    })
    @ApiProperty()
    @IsNotEmpty()
    token: string;

    @ApiProperty({
        description: 'your new password',
    })
    @ApiProperty()
    @IsNotEmpty()
    newPassword: string;
}

export class ValidateTokenResetPasswordDto {
    @ApiProperty({
        description:
            'your reset password token which is a unique uuid with timer of 10 mins to reset your password in that duration',
    })
    @ApiProperty()
    @IsNotEmpty()
    token: string;
}
