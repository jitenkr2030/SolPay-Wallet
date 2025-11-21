import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FiatQuote, FiatCurrency } from '../dto/fiat.dto';
import * as crypto from 'crypto';

export interface RampOnRampParams {
  walletAddress: string;
  fiatAmount: number;
  fiatCurrency: FiatCurrency;
  cryptoCurrency: string;
  userEmail?: string;
}

export interface RampOnRampResponse {
  widgetUrl: string;
  purchaseId: string;
  expiresAt: Date;
}

@Injectable()
export class RampProvider {
  private readonly logger = new Logger(RampProvider.name);
  private readonly apiKey: string;
  private readonly apiUrl = 'https://api.ramp.network/api';
  private readonly widgetUrl = 'https://widget.ramp.network';
  private enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('RAMP_API_KEY');
    this.enabled = !!this.apiKey;

    if (this.enabled) {
      this.logger.log('Ramp Network provider initialized');
    } else {
      this.logger.warn('Ramp Network provider disabled - no API key configured');
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async getQuote(
    fiatAmount: number,
    fiatCurrency: string,
    cryptoCurrency: string,
  ): Promise<FiatQuote> {
    if (!this.enabled) {
      throw new Error('Ramp provider is not enabled');
    }

    this.logger.log(`Getting Ramp quote: ${fiatAmount} ${fiatCurrency} -> ${cryptoCurrency}`);

    try {
      // Call Ramp API for real-time quote
      const response = await fetch(
        `${this.apiUrl}/host-api/quote?fiatCurrency=${fiatCurrency}&fiatValue=${fiatAmount}&cryptoAssetSymbol=${cryptoCurrency}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      if (!response.ok) {
        throw new Error(`Ramp API error: ${response.statusText}`);
      }

      const data = await response.json();

      // Ramp typically charges 0.49% - 2.9% depending on payment method
      const providerFee = data.appliedFee || fiatAmount * 0.0249;
      const platformFee = fiatAmount * 0.01; // 1% platform fee
      const networkFee = 0.000005 * this.getSolPrice(fiatCurrency);
      const totalFee = providerFee + platformFee + networkFee;

      return {
        provider: 'ramp' as any,
        fiatAmount,
        fiatCurrency,
        cryptoAmount: parseFloat(data.cryptoAmount || '0'),
        cryptoCurrency,
        exchangeRate: parseFloat(data.assetExchangeRate || '0'),
        fees: {
          providerFee,
          networkFee,
          platformFee,
          totalFee,
        },
        estimatedTime: '5-15 minutes',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
      };
    } catch (error) {
      this.logger.error(`Failed to get Ramp quote: ${error.message}`);
      
      // Fallback to estimated quote
      const providerFee = fiatAmount * 0.0249;
      const platformFee = fiatAmount * 0.01;
      const networkFee = 0.000005 * this.getSolPrice(fiatCurrency);
      const totalFee = providerFee + platformFee + networkFee;
      const netAmount = fiatAmount - totalFee;
      const exchangeRate = this.getEstimatedExchangeRate(fiatCurrency, cryptoCurrency);
      const cryptoAmount = netAmount * exchangeRate;

      return {
        provider: 'ramp' as any,
        fiatAmount,
        fiatCurrency,
        cryptoAmount,
        cryptoCurrency,
        exchangeRate,
        fees: {
          providerFee,
          networkFee,
          platformFee,
          totalFee,
        },
        estimatedTime: '5-15 minutes',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      };
    }
  }

  async createOnRampSession(params: RampOnRampParams): Promise<RampOnRampResponse> {
    if (!this.enabled) {
      throw new Error('Ramp provider is not enabled');
    }

    this.logger.log(`Creating Ramp on-ramp session for ${params.walletAddress}`);

    const purchaseId = this.generatePurchaseId();
    const hostAppName = this.configService.get<string>('APP_NAME') || 'SolPay Wallet';
    const hostLogoUrl = this.configService.get<string>('APP_LOGO_URL') || '';
    const webhookUrl = `${this.configService.get('API_URL')}/api/v1/fiat/webhook/ramp`;

    // Build Ramp widget URL with parameters
    const widgetParams = new URLSearchParams({
      hostApiKey: this.apiKey,
      hostAppName,
      hostLogoUrl,
      swapAsset: `SOLANA_${params.cryptoCurrency}`,
      fiatCurrency: params.fiatCurrency,
      fiatValue: params.fiatAmount.toString(),
      userAddress: params.walletAddress,
      webhookStatusUrl: webhookUrl,
      finalUrl: `${this.configService.get('APP_URL')}/fiat/success`,
      ...(params.userEmail && { userEmailAddress: params.userEmail }),
    });

    const widgetUrl = `${this.widgetUrl}?${widgetParams.toString()}`;

    this.logger.log(`Ramp widget URL created: ${purchaseId}`);

    return {
      widgetUrl,
      purchaseId,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
    };
  }

  async getPurchaseStatus(purchaseId: string): Promise<{
    status: string;
    cryptoAmount?: number;
    cryptoCurrency?: string;
    fiatAmount?: number;
    fiatCurrency?: string;
  }> {
    if (!this.enabled) {
      throw new Error('Ramp provider is not enabled');
    }

    try {
      const response = await fetch(
        `${this.apiUrl}/host-api/purchase/${purchaseId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      if (!response.ok) {
        throw new Error(`Ramp API error: ${response.statusText}`);
      }

      const data = await response.json();

      return {
        status: data.status,
        cryptoAmount: parseFloat(data.cryptoAmount || '0'),
        cryptoCurrency: data.asset?.symbol,
        fiatAmount: parseFloat(data.fiatValue || '0'),
        fiatCurrency: data.fiatCurrency,
      };
    } catch (error) {
      this.logger.error(`Failed to get purchase status: ${error.message}`);
      throw error;
    }
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    const webhookSecret = this.configService.get<string>('RAMP_WEBHOOK_SECRET');
    if (!webhookSecret) {
      this.logger.warn('Ramp webhook secret not configured');
      return false;
    }

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(payload)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature),
    );
  }

  async handleWebhook(payload: any): Promise<{
    type: string;
    purchaseId: string;
    status: string;
    cryptoAmount?: number;
    cryptoCurrency?: string;
    txHash?: string;
  }> {
    this.logger.log(`Handling Ramp webhook: ${payload.type}`);

    const status = this.mapRampStatus(payload.purchase?.status);

    return {
      type: payload.type,
      purchaseId: payload.purchase?.id,
      status,
      cryptoAmount: parseFloat(payload.purchase?.cryptoAmount || '0'),
      cryptoCurrency: payload.purchase?.asset?.symbol,
      txHash: payload.purchase?.cryptoTxHash,
    };
  }

  private mapRampStatus(rampStatus: string): string {
    const statusMap: { [key: string]: string } = {
      'INITIALIZED': 'pending',
      'PAYMENT_STARTED': 'processing',
      'PAYMENT_IN_PROGRESS': 'processing',
      'PAYMENT_EXECUTED': 'processing',
      'FIAT_SENT': 'processing',
      'FIAT_RECEIVED': 'processing',
      'RELEASING': 'processing',
      'RELEASED': 'completed',
      'EXPIRED': 'expired',
      'CANCELLED': 'cancelled',
    };

    return statusMap[rampStatus] || 'pending';
  }

  private generatePurchaseId(): string {
    return `ramp_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  private getEstimatedExchangeRate(fiatCurrency: string, cryptoCurrency: string): number {
    const solPriceUSD = 100;
    const usdcPriceUSD = 1;

    const fiatToUSD: { [key: string]: number } = {
      USD: 1,
      EUR: 1.1,
      GBP: 1.27,
      INR: 0.012,
      JPY: 0.0067,
      AUD: 0.65,
      CAD: 0.73,
    };

    const cryptoPrices: { [key: string]: number } = {
      SOL: solPriceUSD,
      USDC: usdcPriceUSD,
      USDT: usdcPriceUSD,
    };

    const fiatRate = fiatToUSD[fiatCurrency] || 1;
    const cryptoPrice = cryptoPrices[cryptoCurrency] || solPriceUSD;

    return fiatRate / cryptoPrice;
  }

  private getSolPrice(fiatCurrency: string): number {
    const prices: { [key: string]: number } = {
      USD: 100,
      EUR: 91,
      GBP: 79,
      INR: 8333,
      JPY: 14925,
      AUD: 154,
      CAD: 137,
    };

    return prices[fiatCurrency] || 100;
  }
}
