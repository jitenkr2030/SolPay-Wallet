import { IsEmail, IsEnum, IsOptional, IsString, MaxLength, MinLength, IsBoolean } from 'class-validator';
import { WalletType, KYCStatus, UserRole } from '../user.entity';

export class CreateUserDto {
  @IsString()
  @MinLength(32)
  @MaxLength(64)
  pubkey: string;

  @IsEnum(WalletType)
  @IsOptional()
  walletType?: WalletType;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MinLength(10)
  @MaxLength(20)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  username?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  fullName?: string;

  @IsString()
  @IsOptional()
  encryptedPrivateKey?: string;
}

export class UpdateUserDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MinLength(10)
  @MaxLength(20)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  username?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  fullName?: string;

  @IsOptional()
  preferences?: {
    currency?: string;
    language?: string;
    notifications?: boolean;
    theme?: string;
  };
}

export class UpdateKYCStatusDto {
  @IsEnum(KYCStatus)
  kycStatus: KYCStatus;

  @IsOptional()
  kycData?: {
    documentType?: string;
    documentNumber?: string;
    verifiedAt?: Date;
    rejectionReason?: string;
  };
}

export class VerifyEmailDto {
  @IsString()
  token: string;
}

export class Enable2FADto {
  @IsString()
  @MinLength(6)
  @MaxLength(6)
  code: string;
}
