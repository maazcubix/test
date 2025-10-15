import {
    CanActivate,
    ExecutionContext,
    Injectable,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class SubscriptionGuard implements CanActivate {
    constructor(private readonly databaseService: DatabaseService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const user = request.user; // populated by JwtAuthGuard

        if (!user) {
            throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
        }

        // 1️⃣ Check JWT claim first
        const now = new Date();``
        if (
            user.subscriptionValidUntil &&
            new Date(user.subscriptionValidUntil) > now
        ) {
            return true; // still valid → skip DB
        }

        // 2️⃣ Fallback: Fetch from DB
        const freshUser =
            await this.databaseService.repositories.userModel.findById(
                user._id,
            );

        if (!freshUser?.subscription?.isSubscriptionActive) {
            throw new HttpException(
                'Subscription expired',
                HttpStatus.PAYMENT_REQUIRED,
            );
        }

        return true;
    }
}
