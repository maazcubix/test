import {
    BadRequestException,
    ExecutionContext,
    ForbiddenException,
    Headers,
    Injectable,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
    constructor(private reflector: Reflector) {
        super();
    }
    canActivate(context: ExecutionContext) {
        const request = context.switchToHttp().getRequest();
        const ip = request.connection.remoteAddress;
        return super.canActivate(context);
    }

    handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
     
        //  console.log('user==========>', user);
        if (err || !user) {
            throw err || new UnauthorizedException();
        }
        // Check if profile validation should be skipped for this route
        const skipProfileCheck = this.reflector.get<boolean>(
            'skipProfileCheck',
            context.getHandler(),
        );
        // console.log(skipProfileCheck, user.isOnboarded);
        if (!skipProfileCheck && !user.isOnboarded) {
            throw new BadRequestException(
                'Your profile is incomplete. Please complete your profile to proceed.',
            );
        }

        return user;
    }
    }
