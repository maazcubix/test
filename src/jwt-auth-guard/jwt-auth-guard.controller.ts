import { Controller } from '@nestjs/common';
import { JsonWebTokenService } from './jwt-auth-guard.service';

@Controller('jwt-auth-guard')
export class JwtAuthGuardController {
  constructor(private readonly jwtAuthGuardService: JsonWebTokenService) {}
}
