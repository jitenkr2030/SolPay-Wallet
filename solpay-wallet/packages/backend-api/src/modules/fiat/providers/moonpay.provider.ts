import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FiatQuote, FiatCurrency } from '../dto/fiat.dto';
import * as crypto from 'crypto';

export interface MoonPayOnRampParams {
  walletAddress: string;
  fiatAmount: number;
  fiatCurrency: FiatCurrency;
  cryptoCurrency: string;
  userEmail?: string;
}

export interface MoonPayOnRampResponse {
  widgetUrl: string;
  transactionId: string;
  expiresAt: Date;
}

@Injectable()
export class MoonPayProvider {
  private readonly logger = new Logger(MoonPayProvider.name);
  private readonly apiKey: string;
  private readonly secretKey: string;
  private readonly apiUrl = 'https://api.moonpay.com';
  private readonly widgetUrl = 'https://buy.moonpay.com';
  private enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('MOONPAY_API_KEY');
    this.secretKey = this.configService.get<string>('MOONPAY_SECRET_KEY');
    this.enabled = !!(this.apiKey && this.secretKey);

    if (this.enabled) {
      this.logger.log('MoonPay provider initialized');
    } else {
      this.logger.warn('MoonPay provider disabled - no API key configured');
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
      throw new Error('MoonPay provider is not enabled');
    }

    this.logger.log(`Getting MoonPay quote: ${fiatAmount} ${fiatCurrency} -> ${cryptoCurrency}`);

    try {
      // Call MoonPay API for real-time quote
      const baseCurrencyCode = fiatCurrency.toLowerCase();
      const currencyCode = this.mapCryptoToCurrency(cryptoCurrency);

      const url = `${this.apiUrl}/v3/currencies/${currencyCode}/buy_quote/?apiKey=${this.apiKey}&baseCurrencyCode=${baseCurrencyCode}&baseCurrencyAmount=${fiatAmount}`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`MoonPay API error: ${response.statusText}`);
      }

      const data = await response.json();

      const totalFee = parseFloat(data.feeAmount || '0') + parseFloat(data.extraFeeAmount || '0');
      const networkFee = parseFloat(data.networkFeeAmount || '0');
      const providerFee = totalFee - networkFee;
      const platformFee = fiatAmount * 0.01; // 1% platform fee

      return {
        provider: 'moonpay' as any,
        fiatAmount,
        fiatCurrency,
        cryptoAmount: parseFloat(data.quoteCurrencyAmount || '0'),
        cryptoCurrency,
        exchangeRate: parseFloat(data.quoteCurrencyPrice || '0'),
        fees: {
          providerFee,
          networkFee,
          platformFee,
          totalFee: totalFee + platformFee,
        },
        estimatedTime: '10-30 minutes',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
      };
    } catch (error) {
      this.logger.error(`Failed to get MoonPay quote: ${error.message}`);
      
      // Fallback to estimated quote
      const providerFee = fiatAmount * 0.0449; // MoonPay typically 4.49%
      const platformFee = fiatAmount * 0.01;
      const networkFee = 0.000005 * this.getSolPrice(fiatCurrency);
      const totalFee = providerFee + platformFee + networkFee;
      const netAmount = fiatAmount - totalFee;
      const exchangeRate = this.getEstimatedExchangeRate(fiatCurrency, cryptoCurrency);
      const cryptoAmount = netAmount * exchangeRate;

      return {
        provider: 'moonpay' as any,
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
        estimatedTime: '10-30 minutes',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      };
    }
  }

  async createOnRampSession(params: MoonPayOnRampParams): Promise<MoonPayOnRampResponse> {
    if (!this.enabled) {
      throw new Error('MoonPay provider is not enabled');
    }

    this.logger.log(`Creating MoonPay on-ramp session for ${params.walletAddress}`);

    const transactionId = this.generateTransactionId();
    const currencyCode = this.mapCryptoToCurrency(params.cryptoCurrency);
    
    // Build MoonPay widget URL with signed parameters
    const widgetParams: any = {
      apiKey: this.apiKey,
      currencyCode,
      baseCurrencyCode: params.fiatCurrency.toLowerCase(),
      baseCurrencyAmount: params.fiatAmount.toString(),
      walletAddress: params.walletAddress,
      externalTransactionId: transactionId,
      redirectURL: `${this.configService.get('APP_URL')}/fiat/success`,
      ...(params.userEmail && { email: params.userEmail }),
    };

    // Sign the URL for security
    const signature = this.signUrl(widgetParams);
    widgetParams.signature = signature;

    const widgetUrl = `${this.widgetUrl}?${new URLSearchParams(widgetParams).toString()}`;

    this.logger.log(`MoonPay widget URL created: ${transactionId}`);

    return {
      widgetUrl,
      transactionId,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
    };
  }

  async getTransactionStatus(transactionId: string): Promise<{
    status: string;
    cryptoAmount?: number;
    cryptoCurrency?: string;
    fiatAmount?: number;
    fiatCurrency?: string;
    txHash?: string;
  }> {
    if (!this.enabled) {
      throw new Error('MoonPay provider is not enabled');
    }

    try {
      const response = await fetch(
        `${this.apiUrl}/v1/transactions/ext/${transactionId}?apiKey=${this.apiKey}`,
        {
          headers: {
            'Authorization': `Bearer ${this.secretKey}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`MoonPay API error: ${response.statusText}`);
      }

      const data = await response.json();

      return {
        status: this.mapMoonPayStatus(data.status),
        cryptoAmount: parseFloat(data.quoteCurrencyAmount || '0'),
        cryptoCurrency: data.currency?.code?.toUpperCase(),
        fiatAmount: parseFloat(data.baseCurrencyAmount || '0'),
        fiatCurrency: data.baseCurrency?.code?.toUpperCase(),
        txHash: data.cryptoTransactionId,
      };
    } catch (error) {
      this.logger.error(`Failed to get transaction status: ${error.message}`);
      throw error;
    }
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(payload)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature),
    );
  }

  async handleWebhook(payload: any): Promise<{
    type: string;
    transactionId: string;
    externalId?: string;
    status: string;
    cryptoAmount?: number;
    cryptoCurrency?: string;
    txHash?: string;
  }> {
    this.logger.log(`Handling MoonPay webhook: ${payload.type}`);

    const status = this.mapMoonPayStatus(payload.data?.status);

    return {
      type: payload.type,
      transactionId: payload.data?.id,
      externalId: payload.data?.externalTransactionId,
      status,
      cryptoAmount: parseFloat(payload.data?.quoteCurrencyAmount || '0'),
      cryptoCurrency: payload.data?.currency?.code?.toUpperCase(),
      txHash: payload.data?.cryptoTransactionId,
    };
  }

  private mapMoonPayStatus(moonPayStatus: string): string {
    const statusMap: { [key: string]: string } = {
      'waitingPayment': 'pending',
      'pending': 'processing',
      'waitingAuthorization': 'processing',
      'pendingTransaction': 'processing',
      'completed': 'completed',
      'failed': 'failed',
      'expired': 'expired',
    };

    return statusMap[moonPayStatus] || 'pending';
  }

  private mapCryptoToCurrency(crypto: string): string {
    const currencyMap: { [key: string]: string } = {
      'SOL': 'sol',
      'USDC': 'usdc',
      'USDT': 'usdt',
    };

    return currencyMap[crypto] || crypto.toLowerCase();
  }

  private signUrl(params: any): string {
    // Create query string from params
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}=${encodeURIComponent(params[key])}`)
      .join('&');

    // Sign the query string
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(sortedParams)
      .digest('base64');
  }

  private generateTransactionId(): string {
    return `moonpay_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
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
