import { IsString, IsEnum, IsOptional, MaxLength, IsDecimal, IsArray, IsUrl, IsObject } from 'class-validator';
import { InvoiceStatus } from '../invoice.entity';

export class CreateInvoiceDto {
  @IsDecimal()
  amount: string;

  @IsString()
  @MaxLength(64)
  mint: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  label?: string;

  @IsString()
  @IsOptional()
  message?: string;

  @IsString()
  @IsOptional()
  memo?: string;

  @IsArray()
  @IsOptional()
  items?: {
    name: string;
    description?: string;
    quantity: number;
    price: string;
  }[];

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @IsUrl()
  @IsOptional()
  webhookUrl?: string;

  @IsOptional()
  expiresInMinutes?: number;
}

export class UpdateInvoiceDto {
  @IsEnum(InvoiceStatus)
  @IsOptional()
  status?: InvoiceStatus;

  @IsString()
  @IsOptional()
  @MaxLength(128)
  txSignature?: string;

  @IsString()
  @IsOptional()
  @MaxLength(64)
  customerPubkey?: string;
}

export class GetInvoicesQueryDto {
  @IsEnum(InvoiceStatus)
  @IsOptional()
  status?: InvoiceStatus;

  @IsString()
  @IsOptional()
  merchantId?: string;

  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;
}

export class VerifyPaymentDto {
  @IsString()
  @MaxLength(64)
  reference: string;

  @IsString()
  @MaxLength(128)
  signature: string;
}
