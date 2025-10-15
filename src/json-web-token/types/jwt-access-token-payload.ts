import { UserType } from 'src/common/enums/userType.enum';

export interface JwtAccessTokenPayload {
    _id?: string;
    sessionId?: string;
    isOnboarded?: boolean;
    userType?: UserType;
    iat?: number;
    exp?: number;
    payment?: Date;
}
