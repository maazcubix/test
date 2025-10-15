import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';

export const GetUser = createParamDecorator(
    (data: unknown, input: ExecutionContext) => {
        const request = input.switchToHttp().getRequest();
        return request.user as JwtUser;
    },
);

export const GetUserIpInfo = createParamDecorator(
    (data: unknown, input: ExecutionContext) => {
        const req = input.switchToHttp().getRequest();

        const ips = req?.ips ?? [];
        const ipOnly = req.ip;
        const xRealIpHeader = req.headers['X-Real-IP'] ?? '';
        const xForwardedForHeader = req.headers['X-Forwarded-For'] ?? '';

        return {
            ips,
            ipOnly,
            xRealIpHeader,
            xForwardedForHeader,
            headers: req.headers,
        };
        /*
    const ip = req.ips.length ? req.ips[0] : req.ip;
    return ip;
    */
    },
);
