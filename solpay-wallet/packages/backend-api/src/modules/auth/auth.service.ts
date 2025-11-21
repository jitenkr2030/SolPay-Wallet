import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { WalletLoginDto, RefreshTokenDto, GenerateNonceDto } from './dto/auth.dto';
import { PublicKey } from '@solana/web3.js';
import * as nacl from 'tweetnacl';
import * as bs58 from 'bs58';
import * as crypto from 'crypto';

interface NonceStore {
  [pubkey: string]: {
    nonce: string;
    expiresAt: number;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private nonceStore: NonceStore = {};
  private readonly NONCE_EXPIRY = 5 * 60 * 1000; // 5 minutes

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    // Clean up expired nonces every minute
    setInterval(() => this.cleanupExpiredNonces(), 60000);
  }

  async generateNonce(dto: GenerateNonceDto): Promise<{ nonce: string }> {
    this.logger.log(`Generating nonce for pubkey: ${dto.pubkey}`);

    // Validate public key format
    try {
      new PublicKey(dto.pubkey);
    } catch (error) {
      throw new UnauthorizedException('Invalid public key format');
    }

    const nonce = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + this.NONCE_EXPIRY;

    this.nonceStore[dto.pubkey] = {
      nonce,
      expiresAt,
    };

    this.logger.log(`Nonce generated for ${dto.pubkey}`);

    return { nonce };
  }

  async validateWalletSignature(dto: WalletLoginDto): Promise<boolean> {
    this.logger.log(`Validating wallet signature for: ${dto.pubkey}`);

    // Check if nonce exists and is valid
    const storedNonce = this.nonceStore[dto.pubkey];
    if (!storedNonce) {
      throw new UnauthorizedException('Nonce not found. Please request a new nonce.');
    }

    if (Date.now() > storedNonce.expiresAt) {
      delete this.nonceStore[dto.pubkey];
      throw new UnauthorizedException('Nonce expired. Please request a new nonce.');
    }

    // Verify that the message contains the nonce
    if (!dto.message.includes(storedNonce.nonce)) {
      throw new UnauthorizedException('Message does not contain valid nonce');
    }

    try {
      // Verify the signature
      const publicKey = new PublicKey(dto.pubkey);
      const messageBytes = new TextEncoder().encode(dto.message);
      const signatureBytes = bs58.decode(dto.signature);
      const publicKeyBytes = publicKey.toBytes();

      const isValid = nacl.sign.detached.verify(
        messageBytes,
        signatureBytes,
        publicKeyBytes,
      );

      if (!isValid) {
        throw new UnauthorizedException('Invalid signature');
      }

      // Remove used nonce
      delete this.nonceStore[dto.pubkey];

      this.logger.log(`Signature validated successfully for ${dto.pubkey}`);
      return true;

    } catch (error) {
      this.logger.error(`Signature validation failed: ${error.message}`);
      throw new UnauthorizedException('Signature verification failed');
    }
  }

  async login(dto: WalletLoginDto): Promise<{
    accessToken: string;
    refreshToken: string;
    user: any;
  }> {
    this.logger.log(`Login attempt for pubkey: ${dto.pubkey}`);

    // Validate signature
    await this.validateWalletSignature(dto);

    // Find or create user
    let user = await this.usersService.findByPubkey(dto.pubkey);

    if (!user) {
      this.logger.log(`Creating new user for pubkey: ${dto.pubkey}`);
      user = await this.usersService.create({
        pubkey: dto.pubkey,
        walletType: 'non-custodial',
      });
    }

    // Update last login
    await this.usersService.updateLastLogin(user.id, 'unknown');

    // Generate tokens
    const payload = {
      sub: user.id,
      pubkey: user.pubkey,
      email: user.email,
      role: user.role,
      type: 'access',
    };

    const refreshPayload = {
      sub: user.id,
      type: 'refresh',
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '15m',
    });

    const refreshToken = this.jwtService.sign(refreshPayload, {
      expiresIn: '7d',
    });

    this.logger.log(`User logged in successfully: ${user.id}`);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        pubkey: user.pubkey,
        email: user.email,
        role: user.role,
        kycStatus: user.kycStatus,
        walletType: user.walletType,
      },
    };
  }

  async refresh(dto: RefreshTokenDto): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    this.logger.log('Refreshing access token');

    try {
      const payload = this.jwtService.verify(dto.refreshToken);

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const user = await this.usersService.findById(payload.sub);

      const newAccessPayload = {
        sub: user.id,
        pubkey: user.pubkey,
        email: user.email,
        role: user.role,
        type: 'access',
      };

      const newRefreshPayload = {
        sub: user.id,
        type: 'refresh',
      };

      const accessToken = this.jwtService.sign(newAccessPayload, {
        expiresIn: '15m',
      });

      const refreshToken = this.jwtService.sign(newRefreshPayload, {
        expiresIn: '7d',
      });

      this.logger.log(`Token refreshed for user: ${user.id}`);

      return {
        accessToken,
        refreshToken,
      };

    } catch (error) {
      this.logger.error(`Token refresh failed: ${error.message}`);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string): Promise<void> {
    this.logger.log(`User logged out: ${userId}`);
    // In production, add token to blacklist or invalidate refresh tokens in database
  }

  private cleanupExpiredNonces(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [pubkey, data] of Object.entries(this.nonceStore)) {
      if (now > data.expiresAt) {
        delete this.nonceStore[pubkey];
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.logger.log(`Cleaned up ${cleaned} expired nonces`);
    }
  }

  async validateApiKey(apiKey: string): Promise<any> {
    // For merchant API authentication
    this.logger.log('Validating API key');
    
    // This would check against merchant API keys in the database
    // For now, return a placeholder
    return null;
  }

  async verifyToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
