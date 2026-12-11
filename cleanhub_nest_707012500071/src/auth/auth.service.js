import {
  UnprocessableEntityException,
  ConflictException,
  Dependencies,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UnprocessableEntityException as PasswordError } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { revokedTokens } from './token-blacklist';
@Injectable()
@Dependencies(UsersService, JwtService)
export class AuthService {
  constructor(usersService, jwtService) {
    this.usersService = usersService;
    this.jwtService = jwtService;
  }
  async register(data) {
    if (data.password !== data.password_confirmation)
      throw new UnprocessableEntityException({
        message: 'Konfirmasi tidak sama',
        errors: { password_confirmation: ['Ulangi kata sandi dengan benar'] },
      });
    if (Buffer.byteLength(data.password) > 72)
      throw new PasswordError({
        message: 'Password terlalu panjang',
        errors: { password: ['Maksimal 72 byte'] },
      });
    if (await this.usersService.findByEmail(data.email)) {
      throw new ConflictException('Email sudah terdaftar');
    }
    // Password disimpan dalam bentuk hash, bukan teks asli
    let user;
    try {
      user = await this.usersService.create({
        name: data.name,
        username: data.username,
        email: data.email,
        password: await bcrypt.hash(data.password, 10),
      });
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY' || e.driverError?.code === 'ER_DUP_ENTRY')
        throw new ConflictException('Email atau username sudah terdaftar');
      throw e;
    }
    return {
      message: 'Registrasi berhasil',
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        username: user.username,
        email: user.email,
      },
    };
  }
  async login(data) {
    const user = await this.usersService.findByEmail(data.email);
    const valid =
      user &&
      Buffer.byteLength(data.password) <= 72 &&
      (await bcrypt.compare(data.password, user.password));
    if (!valid) {
      throw new UnauthorizedException('Email atau password salah');
    }
    const payload = {
      jti: crypto.randomUUID(),
      sub: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    };
    return {
      message: 'Login berhasil',
      token_type: 'Bearer',
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        username: user.username,
        email: user.email,
      },
    };
  }
  async me(userId) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Pengguna tidak ditemukan');
    }
    return {
      id: user.id,
      name: user.name,
      role: user.role,
      username: user.username,
      email: user.email,
    };
  }
  logout(token) {
    revokedTokens.add(token);
    return { message: 'Logout berhasil' };
  }
}
