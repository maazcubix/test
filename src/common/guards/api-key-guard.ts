// api-key.guard.ts
import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class ApiKeyGuard implements CanActivate {
    private readonly API_KEY = process.env.N8N_WEBHOOK_API_KEY;

    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<Request>();
        const apiKeyHeader = request.headers['api-key'];

        if (!apiKeyHeader) {
            throw new UnauthorizedException('Missing api-key header');
        }

        if (apiKeyHeader !== this.API_KEY) {
            throw new UnauthorizedException('Invalid API key');
        }

        return true;
    }
}
