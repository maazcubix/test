import { Types } from 'mongoose';

export interface IRefreshToken {
  accessToken?: string;
  refreshToken?: string;
}

export interface ISocialLoginData {
  username?: string;
  email?: string;
  profilePicUrl?: string | null;
  referralId?: Types.ObjectId;
  socialId?: string;
  [key: string]: any;
}
