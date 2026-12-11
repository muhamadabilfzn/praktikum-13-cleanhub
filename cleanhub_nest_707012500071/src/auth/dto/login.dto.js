import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @MaxLength(150)
  @IsEmail({}, { message: 'Format email tidak valid' })
  email;
  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi' })
  password;
}
