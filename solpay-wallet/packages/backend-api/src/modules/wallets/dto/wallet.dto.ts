import { IsString, IsEnum, IsOptional, MaxLength, IsBoolean, IsDecimal, IsArray } from 'class-validator';
import { Network, WalletStatus } from '../wallet.entity';

export class CreateWalletDto {
  @IsString()
  @MaxLength(64)
  address: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  label?: string;

  @IsEnum(Network)
  @IsOptional()
  network?: Network;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

export class UpdateWalletDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  label?: string;

  @IsEnum(WalletStatus)
  @IsOptional()
  status?: WalletStatus;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

export class SyncWalletDto {
  @IsBoolean()
  @IsOptional()
  syncTokens?: boolean;

  @IsBoolean()
  @IsOptional()
  syncNFTs?: boolean;
}

export class TransferDto {
  @IsString()
  @MaxLength(64)
  toAddress: string;

  @IsString()
  @MaxLength(64)
  mint: string;

  @IsDecimal()
  amount: string;

  @IsString()
  @IsOptional()
  memo?: string;
}
