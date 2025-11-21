import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Merchant, MerchantStatus, VerificationStatus } from './merchant.entity';
import {
  CreateMerchantDto,
  UpdateMerchantDto,
  UpdateVerificationDto,
  ConfigureWebhookDto,
  ConfigureSettlementDto,
} from './dto/merchant.dto';
import {
  NotFoundException,
  ConflictException,
} from '../../common/exceptions';
import * as crypto from 'crypto';

@Injectable()
export class MerchantsService {
  private readonly logger = new Logger(MerchantsService.name);

  constructor(
    @InjectRepository(Merchant)
    private readonly merchantRepository: Repository<Merchant>,
  ) {}

  async create(userId: string, dto: CreateMerchantDto): Promise<Merchant> {
    this.logger.log(`Creating merchant for user: ${userId}`);

    // Check if business name already exists
    const existingName = await this.merchantRepository.findOne({
      where: { businessName: dto.businessName },
    });

    if (existingName) {
      throw new ConflictException('Business name already exists');
    }

    // Check if wallet address already registered
    const existingWallet = await this.merchantRepository.findOne({
      where: { walletAddress: dto.walletAddress },
    });

    if (existingWallet) {
      throw new ConflictException('Wallet address already registered as merchant');
    }

    // Generate API key and secret
    const apiKey = this.generateApiKey();
    const apiSecret = this.generateApiSecret();

    const merchant = this.merchantRepository.create({
      ...dto,
      userId,
      apiKey,
      apiSecret,
      status: MerchantStatus.ACTIVE,
      verificationStatus: VerificationStatus.UNVERIFIED,
      feePercentage: '0.5', // Default 0.5% fee
      acceptedTokens: dto.acceptedTokens || [
        'So11111111111111111111111111111111111111112', // SOL
        'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
      ],
      analytics: {
        totalRevenue: '0',
        totalTransactions: 0,
        avgTransactionValue: '0',
      },
    });

    const savedMerchant = await this.merchantRepository.save(merchant);
    this.logger.log(`Merchant created: ${savedMerchant.id}`);

    return savedMerchant;
  }

  async findById(id: string): Promise<Merchant> {
    const merchant = await this.merchantRepository.findOne({
      where: { id },
      relations: ['invoices'],
    });

    if (!merchant) {
      throw new NotFoundException(`Merchant with ID ${id} not found`);
    }

    return merchant;
  }

  async findByUserId(userId: string): Promise<Merchant | null> {
    return this.merchantRepository.findOne({
      where: { userId },
    });
  }

  async findByApiKey(apiKey: string): Promise<Merchant | null> {
    return this.merchantRepository.findOne({
      where: { apiKey },
    });
  }

  async findByWalletAddress(walletAddress: string): Promise<Merchant | null> {
    return this.merchantRepository.findOne({
      where: { walletAddress },
    });
  }

  async findAll(page: number = 1, limit: number = 20): Promise<{
    merchants: Merchant[];
    total: number;
  }> {
    const [merchants, total] = await this.merchantRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { merchants, total };
  }

  async update(id: string, dto: UpdateMerchantDto): Promise<Merchant> {
    this.logger.log(`Updating merchant: ${id}`);

    const merchant = await this.findById(id);

    // Check business name uniqueness if being updated
    if (dto.businessName && dto.businessName !== merchant.businessName) {
      const existingName = await this.merchantRepository.findOne({
        where: { businessName: dto.businessName },
      });

      if (existingName) {
        throw new ConflictException('Business name already exists');
      }
    }

    Object.assign(merchant, dto);
    return this.merchantRepository.save(merchant);
  }

  async updateVerification(id: string, dto: UpdateVerificationDto): Promise<Merchant> {
    this.logger.log(`Updating verification status for merchant: ${id}`);

    const merchant = await this.findById(id);

    merchant.verificationStatus = dto.verificationStatus;

    if (dto.verificationData) {
      merchant.verificationData = {
        ...merchant.verificationData,
        ...dto.verificationData,
      };
    }

    if (dto.verificationStatus === VerificationStatus.VERIFIED) {
      merchant.verifiedAt = new Date();
    }

    return this.merchantRepository.save(merchant);
  }

  async configureWebhook(id: string, dto: ConfigureWebhookDto): Promise<Merchant> {
    this.logger.log(`Configuring webhook for merchant: ${id}`);

    const merchant = await this.findById(id);

    merchant.webhookConfig = {
      url: dto.url,
      events: dto.events,
      secret: dto.secret || crypto.randomBytes(32).toString('hex'),
    };

    return this.merchantRepository.save(merchant);
  }

  async configureSettlement(id: string, dto: ConfigureSettlementDto): Promise<Merchant> {
    this.logger.log(`Configuring settlement for merchant: ${id}`);

    const merchant = await this.findById(id);

    merchant.settlementConfig = {
      autoSettle: dto.autoSettle,
      settlementSchedule: dto.settlementSchedule,
      minimumAmount: dto.minimumAmount,
    };

    return this.merchantRepository.save(merchant);
  }

  async regenerateApiKey(id: string): Promise<{ apiKey: string; apiSecret: string }> {
    this.logger.log(`Regenerating API key for merchant: ${id}`);

    const merchant = await this.findById(id);

    const apiKey = this.generateApiKey();
    const apiSecret = this.generateApiSecret();

    merchant.apiKey = apiKey;
    merchant.apiSecret = apiSecret;

    await this.merchantRepository.save(merchant);

    return { apiKey, apiSecret };
  }

  async updateAnalytics(id: string, invoiceAmount: string): Promise<void> {
    const merchant = await this.findById(id);

    const currentRevenue = parseFloat(merchant.analytics?.totalRevenue || '0');
    const currentTransactions = merchant.analytics?.totalTransactions || 0;

    const newRevenue = currentRevenue + parseFloat(invoiceAmount);
    const newTransactions = currentTransactions + 1;

    merchant.analytics = {
      totalRevenue: newRevenue.toString(),
      totalTransactions: newTransactions,
      avgTransactionValue: (newRevenue / newTransactions).toString(),
      lastTransactionAt: new Date(),
    };

    merchant.lastActiveAt = new Date();

    await this.merchantRepository.save(merchant);
  }

  async suspend(id: string): Promise<Merchant> {
    this.logger.log(`Suspending merchant: ${id}`);

    const merchant = await this.findById(id);
    merchant.status = MerchantStatus.SUSPENDED;

    return this.merchantRepository.save(merchant);
  }

  async activate(id: string): Promise<Merchant> {
    this.logger.log(`Activating merchant: ${id}`);

    const merchant = await this.findById(id);
    merchant.status = MerchantStatus.ACTIVE;

    return this.merchantRepository.save(merchant);
  }

  async close(id: string): Promise<Merchant> {
    this.logger.log(`Closing merchant account: ${id}`);

    const merchant = await this.findById(id);
    merchant.status = MerchantStatus.CLOSED;

    return this.merchantRepository.save(merchant);
  }

  async getDashboardStats(id: string): Promise<{
    totalRevenue: string;
    totalTransactions: number;
    averageTransactionValue: string;
    todayRevenue: string;
    weekRevenue: string;
    monthRevenue: string;
    pendingInvoices: number;
  }> {
    const merchant = await this.findById(id);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);

    const monthAgo = new Date(today);
    monthAgo.setMonth(today.getMonth() - 1);

    // Calculate time-based revenue (simplified - would use invoices in production)
    const todayRevenue = '0'; // Would sum invoices from today
    const weekRevenue = '0'; // Would sum invoices from last week
    const monthRevenue = '0'; // Would sum invoices from last month

    const pendingInvoices = merchant.invoices?.filter(
      inv => inv.status === 'pending',
    ).length || 0;

    return {
      totalRevenue: merchant.analytics?.totalRevenue || '0',
      totalTransactions: merchant.analytics?.totalTransactions || 0,
      averageTransactionValue: merchant.analytics?.avgTransactionValue || '0',
      todayRevenue,
      weekRevenue,
      monthRevenue,
      pendingInvoices,
    };
  }

  async delete(id: string): Promise<void> {
    this.logger.log(`Deleting merchant: ${id}`);

    const merchant = await this.findById(id);
    await this.merchantRepository.remove(merchant);

    this.logger.log(`Merchant deleted: ${id}`);
  }

  private generateApiKey(): string {
    return `sk_live_${crypto.randomBytes(32).toString('hex')}`;
  }

  private generateApiSecret(): string {
    return crypto.randomBytes(48).toString('hex');
  }
}
