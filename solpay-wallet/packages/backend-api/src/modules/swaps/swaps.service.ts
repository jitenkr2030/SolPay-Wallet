import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SolanaRPCException } from '../../common/exceptions';

export interface QuoteParams {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
}

export interface SwapQuote {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: number;
  routePlan: any[];
}

export interface SwapParams {
  quoteResponse: any;
  userPublicKey: string;
  wrapAndUnwrapSol?: boolean;
  prioritizationFeeLamports?: string | number;
  dynamicComputeUnitLimit?: boolean;
}

@Injectable()
export class SwapsService {
  private readonly logger = new Logger(SwapsService.name);
  private jupiterApiUrl: string;
  private tokenListCache: any[] | null = null;
  private tokenListCacheTime: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  constructor(private readonly configService: ConfigService) {
    this.jupiterApiUrl = this.configService.get('JUPITER_API_URL') || 'https://quote-api.jup.ag/v6';
  }

  async getQuote(params: QuoteParams): Promise<SwapQuote> {
    this.logger.log(`Getting quote: ${params.inputMint} -> ${params.outputMint}`);

    const { inputMint, outputMint, amount, slippageBps = 50 } = params;

    const url = `${this.jupiterApiUrl}/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amount}&slippageBps=${slippageBps}`;

    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Jupiter API error: ${error}`);
      }

      const quote = await response.json();
      
      this.logger.log(`Quote received: ${quote.outAmount} for ${quote.inAmount}`);
      
      return quote;
    } catch (error) {
      this.logger.error(`Failed to get quote: ${error.message}`);
      throw new SolanaRPCException(`Failed to get swap quote: ${error.message}`);
    }
  }

  async getSwapTransaction(params: SwapParams): Promise<any> {
    this.logger.log(`Getting swap transaction for user: ${params.userPublicKey}`);

    const url = `${this.jupiterApiUrl}/swap`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quoteResponse: params.quoteResponse,
          userPublicKey: params.userPublicKey,
          wrapAndUnwrapSol: params.wrapAndUnwrapSol !== false,
          dynamicComputeUnitLimit: params.dynamicComputeUnitLimit !== false,
          prioritizationFeeLamports: params.prioritizationFeeLamports || 'auto',
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Jupiter swap API error: ${error}`);
      }

      const swapTransaction = await response.json();
      
      this.logger.log(`Swap transaction received`);
      
      return swapTransaction;
    } catch (error) {
      this.logger.error(`Failed to get swap transaction: ${error.message}`);
      throw new SolanaRPCException(`Failed to get swap transaction: ${error.message}`);
    }
  }

  async getTokenList(refresh: boolean = false): Promise<any[]> {
    // Return cached token list if available and fresh
    const now = Date.now();
    if (!refresh && this.tokenListCache && (now - this.tokenListCacheTime) < this.CACHE_DURATION) {
      this.logger.log('Returning cached token list');
      return this.tokenListCache;
    }

    this.logger.log('Fetching fresh token list from Jupiter');

    try {
      const response = await fetch(`${this.jupiterApiUrl}/tokens`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch token list');
      }

      const tokens = await response.json();
      
      // Update cache
      this.tokenListCache = tokens;
      this.tokenListCacheTime = now;

      this.logger.log(`Token list fetched: ${tokens.length} tokens`);
      
      return tokens;
    } catch (error) {
      this.logger.error(`Failed to fetch token list: ${error.message}`);
      
      // Return cached data if available, even if stale
      if (this.tokenListCache) {
        this.logger.warn('Returning stale token list cache due to fetch error');
        return this.tokenListCache;
      }
      
      throw new SolanaRPCException('Failed to fetch token list');
    }
  }

  async searchTokens(query: string): Promise<any[]> {
    const tokens = await this.getTokenList();
    
    const lowercaseQuery = query.toLowerCase();
    
    return tokens.filter(token => 
      token.symbol?.toLowerCase().includes(lowercaseQuery) ||
      token.name?.toLowerCase().includes(lowercaseQuery) ||
      token.address?.toLowerCase().includes(lowercaseQuery)
    ).slice(0, 20); // Limit to 20 results
  }

  async getTokenByMint(mint: string): Promise<any | null> {
    const tokens = await this.getTokenList();
    
    return tokens.find(token => token.address === mint) || null;
  }

  async getPopularTokens(): Promise<any[]> {
    const tokens = await this.getTokenList();
    
    // Return commonly traded tokens
    const popularMints = [
      'So11111111111111111111111111111111111111112', // SOL
      'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
      'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
      'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', // mSOL
      'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn', // JitoSOL
      '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', // RAY
      'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', // JUP
    ];

    return tokens.filter(token => popularMints.includes(token.address));
  }

  async getPriceImpact(params: QuoteParams): Promise<number> {
    const quote = await this.getQuote(params);
    return quote.priceImpactPct;
  }

  async compareRoutes(params: QuoteParams): Promise<SwapQuote[]> {
    this.logger.log(`Comparing routes for ${params.inputMint} -> ${params.outputMint}`);

    try {
      // Get quotes with different slippage settings
      const slippageOptions = [10, 50, 100, 300]; // 0.1%, 0.5%, 1%, 3%
      
      const quotes = await Promise.all(
        slippageOptions.map(slippage =>
          this.getQuote({ ...params, slippageBps: slippage })
        )
      );

      return quotes;
    } catch (error) {
      this.logger.error(`Failed to compare routes: ${error.message}`);
      throw new SolanaRPCException('Failed to compare swap routes');
    }
  }

  async estimateSwapFee(params: QuoteParams): Promise<{
    platformFee: string;
    networkFee: string;
    totalFee: string;
  }> {
    const quote = await this.getQuote(params);

    // Platform fee is typically included in the route
    // Network fee is for Solana transaction
    const networkFee = '0.000005'; // Approximate SOL fee

    return {
      platformFee: '0', // Jupiter has no platform fee
      networkFee,
      totalFee: networkFee,
    };
  }

  clearCache(): void {
    this.logger.log('Clearing token list cache');
    this.tokenListCache = null;
    this.tokenListCacheTime = 0;
  }
}
