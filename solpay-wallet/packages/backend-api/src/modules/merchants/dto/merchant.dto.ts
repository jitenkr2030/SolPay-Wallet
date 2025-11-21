import { IsString, IsEnum, IsOptional, MaxLength, IsUrl, IsEmail, IsDecimal, IsArray, IsObject, IsBoolean } from 'class-validator';
import { MerchantStatus, VerificationStatus } from '../merchant.entity';

export class CreateMerchantDto {
  @IsString()
  @MaxLength(100)
  businessName: string;

  @IsEmail()
  @IsOptional()
  businessEmail?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  businessPhone?: string;

  @IsString()
  @IsOptional()
  businessAddress?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  businessType?: string;

  @IsString()
  @IsOptional()
  businessDescription?: string;

  @IsUrl()
  @IsOptional()
  website?: string;

  @IsUrl()
  @IsOptional()
  logoUrl?: string;

  @IsString()
  @MaxLength(64)
  walletAddress: string;

  @IsArray()
  @IsOptional()
  acceptedTokens?: string[];
}

export class UpdateMerchantDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  businessName?: string;

  @IsEmail()
  @IsOptional()
  businessEmail?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  businessPhone?: string;

  @IsString()
  @IsOptional()
  businessAddress?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  businessType?: string;

  @IsString()
  @IsOptional()
  businessDescription?: string;

  @IsUrl()
  @IsOptional()
  website?: string;

  @IsUrl()
  @IsOptional()
  logoUrl?: string;

  @IsEnum(MerchantStatus)
  @IsOptional()
  status?: MerchantStatus;

  @IsArray()
  @IsOptional()
  acceptedTokens?: string[];

  @IsDecimal()
  @IsOptional()
  feePercentage?: string;
}

export class UpdateVerificationDto {
  @IsEnum(VerificationStatus)
  verificationStatus: VerificationStatus;

  @IsObject()
  @IsOptional()
  verificationData?: {
    documentType?: string;
    documentNumber?: string;
    verifiedAt?: Date;
    rejectionReason?: string;
  };
}

export class ConfigureWebhookDto {
  @IsUrl()
  url: string;

  @IsArray()
  events: string[];

  @IsString()
  @IsOptional()
  secret?: string;
}

export class ConfigureSettlementDto {
  @IsBoolean()
  autoSettle: boolean;

  @IsString()
  settlementSchedule: string;

  @IsDecimal()
  @IsOptional()
  minimumAmount?: string;
}
