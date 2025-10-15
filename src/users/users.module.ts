import { forwardRef, Module } from '@nestjs/common';

import { DatabaseModule } from 'src/database/database.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AppService } from 'src/app.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
    imports: [DatabaseModule, forwardRef(() => AuthModule)],
    providers: [UsersService, AppService],
    controllers: [UsersController],
    exports: [UsersService],
})
export class UsersModule {}
