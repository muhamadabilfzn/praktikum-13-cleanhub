import { Transform } from 'class-transformer';
import {
  Matches,
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
export class RegisterDto {
  @Matches(/^[A-Za-z0-9_-]{1,50}$/) username;
  @IsString() password_confirmation;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Nama wajib diisi' })
  @MaxLength(100, { message: 'Nama maksimal 100 karakter' })
  name;
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @MaxLength(150)
  @IsEmail({}, { message: 'Format email tidak valid' })
  email;
  @IsString()
  @MaxLength(72)
  @MinLength(8, { message: 'Password minimal 8 karakter' })
  password;
}
