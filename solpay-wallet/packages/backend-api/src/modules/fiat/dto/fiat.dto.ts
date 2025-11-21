import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export enum FiatProvider {
  STRIPE = 'stripe',
  RAMP = 'ramp',
  MOONPAY = 'moonpay',
}

export enum FiatTransactionType {
  ON_RAMP = 'on_ramp',
  OFF_RAMP = 'off_ramp',
}

export enum FiatTransactionStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum FiatCurrency {
  USD = 'USD',
  EUR = 'EUR',
  GBP = 'GBP',
  INR = 'INR',
  JPY = 'JPY',
  AUD = 'AUD',
  CAD = 'CAD',
}

export class CreateOnRampDto {
  @IsNotEmpty()
  @IsString()
  walletAddress: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(10)
  fiatAmount: number;

  @IsNotEmpty()
  @IsEnum(FiatCurrency)
  fiatCurrency: FiatCurrency;

  @IsOptional()
  @IsString()
  cryptoCurrency?: string; // Default: SOL

  @IsOptional()
  @IsEnum(FiatProvider)
  preferredProvider?: FiatProvider;

  @IsOptional()
  @IsString()
  returnUrl?: string;

  @IsOptional()
  @IsString()
  cancelUrl?: string;
}

export class CreateOffRampDto {
  @IsNotEmpty()
  @IsString()
  walletAddress: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  cryptoAmount: number;

  @IsNotEmpty()
  @IsString()
  cryptoCurrency: string; // SOL, USDC, etc.

  @IsNotEmpty()
  @IsEnum(FiatCurrency)
  targetCurrency: FiatCurrency;

  @IsOptional()
  @IsEnum(FiatProvider)
  preferredProvider?: FiatProvider;

  @IsOptional()
  @IsString()
  bankAccount?: string;

  @IsOptional()
  @IsString()
  iban?: string;
}

export class GetFiatQuoteDto {
  @IsNotEmpty()
  @IsEnum(FiatTransactionType)
  type: FiatTransactionType;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsNotEmpty()
  @IsString()
  fromCurrency: string;

  @IsNotEmpty()
  @IsString()
  toCurrency: string;

  @IsOptional()
  @IsEnum(FiatProvider)
  provider?: FiatProvider;
}

export class FiatWebhookDto {
  @IsNotEmpty()
  @IsString()
  provider: string;

  @IsNotEmpty()
  @IsString()
  eventType: string;

  @IsNotEmpty()
  payload: any;

  @IsOptional()
  @IsString()
  signature?: string;
}

export class GetFiatTransactionsDto {
  @IsOptional()
  @IsEnum(FiatTransactionType)
  type?: FiatTransactionType;

  @IsOptional()
  @IsEnum(FiatTransactionStatus)
  status?: FiatTransactionStatus;

  @IsOptional()
  @IsEnum(FiatProvider)
  provider?: FiatProvider;

  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  limit?: number = 20;
}

export class UpdateFiatTransactionDto {
  @IsOptional()
  @IsEnum(FiatTransactionStatus)
  status?: FiatTransactionStatus;

  @IsOptional()
  @IsNumber()
  cryptoAmount?: number;

  @IsOptional()
  @IsString()
  providerTxId?: string;

  @IsOptional()
  @IsString()
  txSignature?: string;

  @IsOptional()
  @IsString()
  failureReason?: string;
}

export interface FiatQuote {
  provider: FiatProvider;
  fiatAmount: number;
  fiatCurrency: string;
  cryptoAmount: number;
  cryptoCurrency: string;
  exchangeRate: number;
  fees: {
    providerFee: number;
    networkFee: number;
    platformFee: number;
    totalFee: number;
  };
  estimatedTime: string; // e.g., "5-10 minutes"
  expiresAt: Date;
}

export interface FiatTransactionResponse {
  id: string;
  type: FiatTransactionType;
  provider: FiatProvider;
  status: FiatTransactionStatus;
  fiatAmount: number;
  fiatCurrency: string;
  cryptoAmount: number;
  cryptoCurrency: string;
  fees: number;
  providerTxId?: string;
  txSignature?: string;
  paymentUrl?: string;
  createdAt: Date;
  completedAt?: Date;
}
