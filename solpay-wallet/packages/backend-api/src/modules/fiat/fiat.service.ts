import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { FiatTransaction } from './entities/fiat-transaction.entity';
import {
  CreateOnRampDto,
  CreateOffRampDto,
  GetFiatQuoteDto,
  GetFiatTransactionsDto,
  UpdateFiatTransactionDto,
  FiatQuote,
  FiatTransactionResponse,
  FiatProvider,
  FiatTransactionStatus,
  FiatTransactionType,
} from './dto/fiat.dto';
import { StripeProvider } from './providers/stripe.provider';
import { RampProvider } from './providers/ramp.provider';
import { MoonPayProvider } from './providers/moonpay.provider';
import { PrometheusService } from '../monitoring/metrics/prometheus.service';
import { Connection, PublicKey, Keypair, SystemProgram, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';

@Injectable()
export class FiatService {
  private readonly logger = new Logger(FiatService.name);
  private connection: Connection;

  constructor(
    @InjectRepository(FiatTransaction)
    private readonly fiatRepository: Repository<FiatTransaction>,
    private readonly stripeProvider: StripeProvider,
    private readonly rampProvider: RampProvider,
    private readonly moonPayProvider: MoonPayProvider,
    private readonly configService: ConfigService,
    private readonly prometheusService: PrometheusService,
  ) {
    const rpcUrl = this.configService.get<string>('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    this.connection = new Connection(rpcUrl, 'confirmed');
  }

  async getQuotes(dto: GetFiatQuoteDto): Promise<FiatQuote[]> {
    this.logger.log(`Getting fiat quotes: ${dto.amount} ${dto.fromCurrency} -> ${dto.toCurrency}`);

    const startTime = Date.now();
    const quotes: FiatQuote[] = [];

    // Get quotes from all enabled providers
    const providers = this.getEnabledProviders();

    if (dto.provider) {
      // Get quote from specific provider
      const provider = this.getProvider(dto.provider);
      if (provider && provider.isEnabled()) {
        try {
          const quote = await provider.getQuote(dto.amount, dto.fromCurrency, dto.toCurrency);
          quotes.push(quote);
        } catch (error) {
          this.logger.error(`Failed to get quote from ${dto.provider}: ${error.message}`);
        }
      }
    } else {
      // Get quotes from all providers
      const quotePromises = providers.map(async (provider) => {
        try {
          return await provider.getQuote(dto.amount, dto.fromCurrency, dto.toCurrency);
        } catch (error) {
          this.logger.error(`Failed to get quote from provider: ${error.message}`);
          return null;
        }
      });

      const results = await Promise.allSettled(quotePromises);
      results.forEach((result) => {
        if (result.status === 'fulfilled' && result.value) {
          quotes.push(result.value);
        }
      });
    }

    if (quotes.length === 0) {
      throw new BadRequestException('No quotes available from providers');
    }

    // Sort quotes by best crypto amount (descending)
    quotes.sort((a, b) => b.cryptoAmount - a.cryptoAmount);

    // Record quote comparison duration metric
    const duration = (Date.now() - startTime) / 1000;
    this.prometheusService.fiatQuoteComparison
      .labels(dto.fromCurrency, dto.type || 'onramp')
      .observe(duration);

    return quotes;
  }

  async createOnRamp(userId: string, dto: CreateOnRampDto): Promise<FiatTransactionResponse> {
    this.logger.log(`Creating on-ramp transaction for user: ${userId}`);

    // Select provider (use preferred or select best available)
    const provider = dto.preferredProvider
      ? this.getProvider(dto.preferredProvider)
      : this.selectBestProvider();

    if (!provider || !provider.isEnabled()) {
      throw new BadRequestException('No fiat provider available');
    }

    const cryptoCurrency = dto.cryptoCurrency || 'SOL';

    // Create transaction record
    const transaction = this.fiatRepository.create({
      userId,
      provider: provider.constructor.name.replace('Provider', '').toLowerCase() as any,
      type: FiatTransactionType.ON_RAMP,
      status: FiatTransactionStatus.PENDING,
      fiatAmount: dto.fiatAmount.toString(),
      fiatCurrency: dto.fiatCurrency,
      cryptoCurrency,
      walletAddress: dto.walletAddress,
      returnUrl: dto.returnUrl,
      cancelUrl: dto.cancelUrl,
      fees: '0', // Will be updated after quote
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
    });

    // Get quote to calculate fees
    try {
      const quote = await provider.getQuote(
        dto.fiatAmount,
        dto.fiatCurrency,
        cryptoCurrency,
      );

      transaction.cryptoAmount = quote.cryptoAmount.toString();
      transaction.exchangeRate = quote.exchangeRate.toString();
      transaction.fees = quote.fees.totalFee.toString();
    } catch (error) {
      this.logger.warn(`Failed to get quote, using estimated values: ${error.message}`);
    }

    const savedTransaction = await this.fiatRepository.save(transaction);

    // Create payment session with provider
    let paymentUrl: string;
    let providerTxId: string;

    try {
      if (provider === this.stripeProvider) {
        const session = await this.stripeProvider.createOnRampSession({
          walletAddress: dto.walletAddress,
          fiatAmount: dto.fiatAmount,
          fiatCurrency: dto.fiatCurrency,
          cryptoCurrency,
          returnUrl: dto.returnUrl,
          cancelUrl: dto.cancelUrl,
        });
        paymentUrl = session.paymentUrl;
        providerTxId = session.sessionId;
      } else if (provider === this.rampProvider) {
        const session = await this.rampProvider.createOnRampSession({
          walletAddress: dto.walletAddress,
          fiatAmount: dto.fiatAmount,
          fiatCurrency: dto.fiatCurrency,
          cryptoCurrency,
        });
        paymentUrl = session.widgetUrl;
        providerTxId = session.purchaseId;
      } else if (provider === this.moonPayProvider) {
        const session = await this.moonPayProvider.createOnRampSession({
          walletAddress: dto.walletAddress,
          fiatAmount: dto.fiatAmount,
          fiatCurrency: dto.fiatCurrency,
          cryptoCurrency,
        });
        paymentUrl = session.widgetUrl;
        providerTxId = session.transactionId;
      }

      // Update transaction with payment details
      savedTransaction.paymentUrl = paymentUrl;
      savedTransaction.providerTxId = providerTxId;
      await this.fiatRepository.save(savedTransaction);

      // Record fiat transaction creation metric
      this.prometheusService.fiatTransactionTotal
        .labels(
          savedTransaction.provider,
          FiatTransactionType.ON_RAMP,
          savedTransaction.fiatCurrency,
          savedTransaction.status
        )
        .inc();

      this.logger.log(`On-ramp transaction created: ${savedTransaction.id}`);

      return this.mapToResponse(savedTransaction);
    } catch (error) {
      this.logger.error(`Failed to create payment session: ${error.message}`);
      
      // Mark transaction as failed
      savedTransaction.status = FiatTransactionStatus.FAILED;
      savedTransaction.failureReason = error.message;
      await this.fiatRepository.save(savedTransaction);

      throw new BadRequestException(`Failed to create payment session: ${error.message}`);
    }
  }

  async createOffRamp(userId: string, dto: CreateOffRampDto): Promise<FiatTransactionResponse> {
    this.logger.log(`Creating off-ramp transaction for user: ${userId}`);

    // Off-ramp implementation (sell crypto for fiat)
    // This requires additional KYC and bank account verification
    // For MVP, we'll create a pending transaction that requires manual processing

    const transaction = this.fiatRepository.create({
      userId,
      provider: dto.preferredProvider || FiatProvider.STRIPE,
      type: FiatTransactionType.OFF_RAMP,
      status: FiatTransactionStatus.PENDING,
      cryptoAmount: dto.cryptoAmount.toString(),
      cryptoCurrency: dto.cryptoCurrency,
      fiatCurrency: dto.targetCurrency,
      walletAddress: dto.walletAddress,
      metadata: {
        bankAccount: dto.bankAccount,
        iban: dto.iban,
      },
      fees: '0',
    });

    const savedTransaction = await this.fiatRepository.save(transaction);

    this.logger.log(`Off-ramp transaction created (pending manual processing): ${savedTransaction.id}`);

    return this.mapToResponse(savedTransaction);
  }

  async getTransaction(id: string): Promise<FiatTransactionResponse> {
    const transaction = await this.fiatRepository.findOne({
      where: { id },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction not found: ${id}`);
    }

    return this.mapToResponse(transaction);
  }

  async getTransactions(userId: string, query: GetFiatTransactionsDto): Promise<{
    transactions: FiatTransactionResponse[];
    total: number;
  }> {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const where: any = { userId };

    if (query.type) {
      where.type = query.type;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.provider) {
      where.provider = query.provider;
    }

    const [transactions, total] = await this.fiatRepository.findAndCount({
      where,
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      transactions: transactions.map(tx => this.mapToResponse(tx)),
      total,
    };
  }

  async updateTransaction(id: string, dto: UpdateFiatTransactionDto): Promise<FiatTransactionResponse> {
    const transaction = await this.fiatRepository.findOne({ where: { id } });

    if (!transaction) {
      throw new NotFoundException(`Transaction not found: ${id}`);
    }

    Object.assign(transaction, dto);

    if (dto.status === FiatTransactionStatus.COMPLETED) {
      transaction.completedAt = new Date();
      
      // Record successful transaction
      this.prometheusService.fiatTransactionSuccess
        .labels(transaction.provider, transaction.type, transaction.fiatCurrency)
        .inc();
      
      // Record transaction duration
      if (transaction.createdAt) {
        const duration = (transaction.completedAt.getTime() - transaction.createdAt.getTime()) / 1000;
        this.prometheusService.fiatTransactionDuration
          .labels(transaction.provider, transaction.type)
          .observe(duration);
      }
      
      // Record transaction amount
      const amount = parseFloat(transaction.fiatAmount || '0');
      if (amount > 0) {
        this.prometheusService.fiatTransactionAmount
          .labels(transaction.provider, transaction.type, transaction.fiatCurrency)
          .observe(amount);
      }
    } else if (dto.status === FiatTransactionStatus.FAILED) {
      // Record failed transaction
      this.prometheusService.fiatTransactionFailure
        .labels(
          transaction.provider,
          transaction.type,
          transaction.fiatCurrency,
          dto.errorMessage || 'unknown'
        )
        .inc();
    }

    const updatedTransaction = await this.fiatRepository.save(transaction);

    return this.mapToResponse(updatedTransaction);
  }

  async handleStripeWebhook(signature: string, payload: string): Promise<void> {
    this.logger.log('Handling Stripe webhook');

    const event = await this.stripeProvider.verifyWebhookSignature(payload, signature);
    const webhookData = await this.stripeProvider.handleWebhook(event);

    if (webhookData.sessionId) {
      // Find transaction by provider session ID
      const transaction = await this.fiatRepository.findOne({
        where: { providerTxId: webhookData.sessionId },
      });

      if (transaction) {
        transaction.webhookReceived = true;

        if (webhookData.status === 'completed') {
          transaction.status = FiatTransactionStatus.COMPLETED;
          transaction.completedAt = new Date();
          // TODO: Send crypto to user's wallet
        } else if (webhookData.status === 'failed') {
          transaction.status = FiatTransactionStatus.FAILED;
        }

        await this.fiatRepository.save(transaction);
        this.logger.log(`Transaction updated from Stripe webhook: ${transaction.id}`);
      }
    }
  }

  async handleRampWebhook(signature: string, payload: any): Promise<void> {
    this.logger.log('Handling Ramp webhook');

    const webhookData = await this.rampProvider.handleWebhook(payload);

    if (webhookData.purchaseId) {
      const transaction = await this.fiatRepository.findOne({
        where: { providerTxId: webhookData.purchaseId },
      });

      if (transaction) {
        transaction.webhookReceived = true;

        if (webhookData.status === 'completed') {
          transaction.status = FiatTransactionStatus.COMPLETED;
          transaction.completedAt = new Date();
          transaction.txSignature = webhookData.txHash;
        } else if (webhookData.status === 'failed' || webhookData.status === 'cancelled') {
          transaction.status = FiatTransactionStatus.FAILED;
        }

        await this.fiatRepository.save(transaction);
        this.logger.log(`Transaction updated from Ramp webhook: ${transaction.id}`);
      }
    }
  }

  async handleMoonPayWebhook(signature: string, payload: any): Promise<void> {
    this.logger.log('Handling MoonPay webhook');

    const webhookData = await this.moonPayProvider.handleWebhook(payload);

    if (webhookData.externalId) {
      const transaction = await this.fiatRepository.findOne({
        where: { providerTxId: webhookData.externalId },
      });

      if (transaction) {
        transaction.webhookReceived = true;

        if (webhookData.status === 'completed') {
          transaction.status = FiatTransactionStatus.COMPLETED;
          transaction.completedAt = new Date();
          transaction.txSignature = webhookData.txHash;
        } else if (webhookData.status === 'failed') {
          transaction.status = FiatTransactionStatus.FAILED;
        }

        await this.fiatRepository.save(transaction);
        this.logger.log(`Transaction updated from MoonPay webhook: ${transaction.id}`);
      }
    }
  }

  private getProvider(provider: FiatProvider) {
    switch (provider) {
      case FiatProvider.STRIPE:
        return this.stripeProvider;
      case FiatProvider.RAMP:
        return this.rampProvider;
      case FiatProvider.MOONPAY:
        return this.moonPayProvider;
      default:
        return null;
    }
  }

  private getEnabledProviders() {
    return [this.stripeProvider, this.rampProvider, this.moonPayProvider].filter(p => p.isEnabled());
  }

  private selectBestProvider() {
    // Priority: Stripe > Ramp > MoonPay (based on fees and reliability)
    // Update provider availability metrics
    this.prometheusService.fiatProviderAvailability.set({ provider: 'stripe' }, this.stripeProvider.isEnabled() ? 1 : 0);
    this.prometheusService.fiatProviderAvailability.set({ provider: 'ramp' }, this.rampProvider.isEnabled() ? 1 : 0);
    this.prometheusService.fiatProviderAvailability.set({ provider: 'moonpay' }, this.moonPayProvider.isEnabled() ? 1 : 0);
    
    if (this.stripeProvider.isEnabled()) return this.stripeProvider;
    if (this.rampProvider.isEnabled()) return this.rampProvider;
    if (this.moonPayProvider.isEnabled()) return this.moonPayProvider;
    return null;
  }

  private mapToResponse(transaction: FiatTransaction): FiatTransactionResponse {
    return {
      id: transaction.id,
      type: transaction.type,
      provider: transaction.provider,
      status: transaction.status,
      fiatAmount: parseFloat(transaction.fiatAmount),
      fiatCurrency: transaction.fiatCurrency,
      cryptoAmount: parseFloat(transaction.cryptoAmount || '0'),
      cryptoCurrency: transaction.cryptoCurrency,
      fees: parseFloat(transaction.fees),
      providerTxId: transaction.providerTxId,
      txSignature: transaction.txSignature,
      paymentUrl: transaction.paymentUrl,
      createdAt: transaction.createdAt,
      completedAt: transaction.completedAt,
    };
  }
}
