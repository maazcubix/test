export interface JwtRefreshTokenPayload {
  sessionId?: string;
  hash?: string;
  iat?: number;
  exp?: number;
}
