import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { User, UserSchema } from 'src/users/user.schema';
import { JsonWebTokenService } from './json-web-token.service';
import { JwtStrategy } from './strategy/jwt-strategy';
import { JwtAdminStrategy } from './strategy/jwt-admin-strategy';
import { JwtRefreshStrategy } from './strategy/jwt-refresh.strategy';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    JwtModule.register({}),
  ],
  providers: [
    JsonWebTokenService,
    JwtStrategy,
    JwtAdminStrategy,
    JwtRefreshStrategy,
  ],
  exports: [JsonWebTokenService],
})
export class JsonWebTokenModule {}
