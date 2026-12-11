import { UsersService } from '../users/users.service';
import {
  Dependencies,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { revokedTokens } from './token-blacklist';
@Injectable()
@Dependencies(JwtService, UsersService)
export class JwtAuthGuard {
  constructor(jwtService, users) {
    this.users = users;
    this.jwtService = jwtService;
  }
  async canActivate(context) {
    const request = context.switchToHttp().getRequest();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Token tidak ditemukan');
    }
    if (revokedTokens.has(token)) {
      throw new UnauthorizedException(
        'Token sudah tidak berlaku, silakan login kembali',
      );
    }
    try {
      request.user = await this.jwtService.verifyAsync(token);
      request.user.role = (await this.users.findById(request.user.sub)).role;
      request.token = token;
    } catch {
      throw new UnauthorizedException('Token tidak valid atau kedaluwarsa');
    }
    return true;
  }
}
