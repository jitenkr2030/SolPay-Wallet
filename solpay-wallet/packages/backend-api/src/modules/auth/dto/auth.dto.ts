import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WalletLoginDto {
  @ApiProperty({ description: 'Wallet public key' })
  @IsString()
  @IsNotEmpty()
  pubkey: string;

  @ApiProperty({ description: 'Signed message' })
  @IsString()
  @IsNotEmpty()
  signature: string;

  @ApiProperty({ description: 'Original message that was signed' })
  @IsString()
  @IsNotEmpty()
  message: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token' })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class GenerateNonceDto {
  @ApiProperty({ description: 'Wallet public key' })
  @IsString()
  @IsNotEmpty()
  pubkey: string;
}
