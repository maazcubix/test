import { JwtAccessTokenPayload } from './jwt-access-token-payload';
import { JwtRefreshTokenPayload } from './jwt-refresh-token-payload';

export type JwtAccessTokenDataPayload = JwtAccessTokenPayload &
  JwtRefreshTokenPayload;
