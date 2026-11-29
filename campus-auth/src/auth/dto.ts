import { Transform } from 'class-transformer';
import { IsEmail, IsJWT, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(100)
  name!: string;

  @Transform(normalizeEmail) @IsEmail()
  email!: string;

  @IsString() @MinLength(8) @MaxLength(128)
  password!: string;
}

export class LoginDto {
  @Transform(normalizeEmail) @IsEmail()
  email!: string;

  @IsString() @IsNotEmpty() @MaxLength(128)
  password!: string;
}

export class RefreshDto {
  @IsJWT()
  refreshToken!: string;
}
