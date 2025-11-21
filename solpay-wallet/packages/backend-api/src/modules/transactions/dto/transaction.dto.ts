import { IsString, IsEnum, IsOptional, MaxLength, IsDecimal, IsArray, IsObject } from 'class-validator';
import { TransactionType, TransactionStatus } from '../transaction.entity';

export class CreateTransactionDto {
  @IsString()
  @MaxLength(128)
  signature: string;

  @IsEnum(TransactionType)
  type: TransactionType;

  @IsString()
  @MaxLength(64)
  fromAddress: string;

  @IsString()
  @MaxLength(64)
  toAddress: string;

  @IsString()
  @MaxLength(64)
  mint: string;

  @IsDecimal()
  amount: string;

  @IsDecimal()
  @IsOptional()
  fee?: string;

  @IsString()
  @IsOptional()
  memo?: string;

  @IsString()
  @IsOptional()
  label?: string;

  @IsObject()
  @IsOptional()
  swapInfo?: {
    inputMint: string;
    outputMint: string;
    inputAmount: string;
    outputAmount: string;
    priceImpact: number;
    slippage: number;
  };

  @IsObject()
  @IsOptional()
  paymentInfo?: {
    invoiceId?: string;
    merchantId?: string;
    reference?: string;
  };
}

export class GetTransactionsQueryDto {
  @IsEnum(TransactionType)
  @IsOptional()
  type?: TransactionType;

  @IsEnum(TransactionStatus)
  @IsOptional()
  status?: TransactionStatus;

  @IsString()
  @IsOptional()
  walletId?: string;

  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;
}
