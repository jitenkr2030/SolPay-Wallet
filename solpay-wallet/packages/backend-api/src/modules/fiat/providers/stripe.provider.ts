import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { FiatQuote, FiatCurrency } from '../dto/fiat.dto';

export interface StripeOnRampParams {
  walletAddress: string;
  fiatAmount: number;
  fiatCurrency: FiatCurrency;
  cryptoCurrency: string;
  returnUrl?: string;
  cancelUrl?: string;
}

export interface StripeOnRampResponse {
  sessionId: string;
  paymentUrl: string;
  expiresAt: Date;
}

@Injectable()
export class StripeProvider {
  private readonly logger = new Logger(StripeProvider.name);
  private stripe: Stripe;
  private enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    this.enabled = !!apiKey;

    if (this.enabled) {
      this.stripe = new Stripe(apiKey, {
        apiVersion: '2024-11-20.acacia',
      });
      this.logger.log('Stripe provider initialized');
    } else {
      this.logger.warn('Stripe provider disabled - no API key configured');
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
      throw new Error('Stripe provider is not enabled');
    }

    this.logger.log(`Getting Stripe quote: ${fiatAmount} ${fiatCurrency} -> ${cryptoCurrency}`);

    // Stripe charges 2.9% + $0.30 for card payments
    const providerFee = fiatAmount * 0.029 + 0.30;
    const platformFee = fiatAmount * 0.01; // 1% platform fee
    const networkFee = 0.000005 * this.getSolPrice(fiatCurrency); // Solana network fee
    const totalFee = providerFee + platformFee + networkFee;

    // Calculate crypto amount after fees
    const netAmount = fiatAmount - totalFee;
    const exchangeRate = await this.getExchangeRate(fiatCurrency, cryptoCurrency);
    const cryptoAmount = netAmount * exchangeRate;

    return {
      provider: 'stripe' as any,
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
      estimatedTime: '5-10 minutes',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
    };
  }

  async createOnRampSession(params: StripeOnRampParams): Promise<StripeOnRampResponse> {
    if (!this.enabled) {
      throw new Error('Stripe provider is not enabled');
    }

    this.logger.log(`Creating Stripe on-ramp session for ${params.walletAddress}`);

    try {
      // Create a Stripe Checkout session for crypto on-ramp
      const session = await this.stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: [
          {
            price_data: {
              currency: params.fiatCurrency.toLowerCase(),
              product_data: {
                name: `${params.cryptoCurrency} Purchase`,
                description: `Buy ${params.cryptoCurrency} with ${params.fiatCurrency}`,
              },
              unit_amount: Math.round(params.fiatAmount * 100), // Convert to cents
            },
            quantity: 1,
          },
        ],
        success_url: params.returnUrl || `${this.configService.get('APP_URL')}/fiat/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: params.cancelUrl || `${this.configService.get('APP_URL')}/fiat/cancel`,
        metadata: {
          wallet_address: params.walletAddress,
          crypto_currency: params.cryptoCurrency,
          fiat_amount: params.fiatAmount.toString(),
          fiat_currency: params.fiatCurrency,
          type: 'on_ramp',
        },
        payment_intent_data: {
          metadata: {
            wallet_address: params.walletAddress,
            crypto_currency: params.cryptoCurrency,
          },
        },
      });

      this.logger.log(`Stripe session created: ${session.id}`);

      return {
        sessionId: session.id,
        paymentUrl: session.url,
        expiresAt: new Date(session.expires_at * 1000),
      };
    } catch (error) {
      this.logger.error(`Failed to create Stripe session: ${error.message}`);
      throw error;
    }
  }

  async getSessionStatus(sessionId: string): Promise<{
    status: string;
    paymentStatus: string;
    amountTotal: number;
    currency: string;
    metadata: any;
  }> {
    if (!this.enabled) {
      throw new Error('Stripe provider is not enabled');
    }

    const session = await this.stripe.checkout.sessions.retrieve(sessionId);

    return {
      status: session.status,
      paymentStatus: session.payment_status,
      amountTotal: session.amount_total / 100,
      currency: session.currency.toUpperCase(),
      metadata: session.metadata,
    };
  }

  async verifyWebhookSignature(payload: string, signature: string): Promise<any> {
    if (!this.enabled) {
      throw new Error('Stripe provider is not enabled');
    }

    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new Error('Stripe webhook secret not configured');
    }

    try {
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret,
      );
      return event;
    } catch (error) {
      this.logger.error(`Webhook signature verification failed: ${error.message}`);
      throw error;
    }
  }

  async handleWebhook(event: Stripe.Event): Promise<{
    type: string;
    sessionId?: string;
    status?: string;
    metadata?: any;
  }> {
    this.logger.log(`Handling Stripe webhook: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session;
        return {
          type: 'payment_completed',
          sessionId: session.id,
          status: 'completed',
          metadata: session.metadata,
        };

      case 'checkout.session.expired':
        const expiredSession = event.data.object as Stripe.Checkout.Session;
        return {
          type: 'payment_expired',
          sessionId: expiredSession.id,
          status: 'expired',
          metadata: expiredSession.metadata,
        };

      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        return {
          type: 'payment_succeeded',
          status: 'succeeded',
          metadata: paymentIntent.metadata,
        };

      case 'payment_intent.payment_failed':
        const failedIntent = event.data.object as Stripe.PaymentIntent;
        return {
          type: 'payment_failed',
          status: 'failed',
          metadata: failedIntent.metadata,
        };

      default:
        this.logger.log(`Unhandled event type: ${event.type}`);
        return { type: event.type };
    }
  }

  private async getExchangeRate(fiatCurrency: string, cryptoCurrency: string): Promise<number> {
    // In production, fetch from a real price API (CoinGecko, CoinMarketCap, etc.)
    // For now, using approximate rates
    const solPriceUSD = 100; // Example: 1 SOL = $100
    const usdcPriceUSD = 1; // 1 USDC = $1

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
    // Approximate SOL price in different currencies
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

  async refundPayment(paymentIntentId: string, amount?: number): Promise<void> {
    if (!this.enabled) {
      throw new Error('Stripe provider is not enabled');
    }

    this.logger.log(`Refunding payment: ${paymentIntentId}`);

    await this.stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount: amount ? Math.round(amount * 100) : undefined,
    });

    this.logger.log(`Refund created for payment: ${paymentIntentId}`);
  }
}
