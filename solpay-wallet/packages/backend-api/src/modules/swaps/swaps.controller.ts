import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { SwapsService, QuoteParams, SwapParams } from './swaps.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('swaps')
@Controller('swaps')
export class SwapsController {
  constructor(private readonly swapsService: SwapsService) {}

  @Get('quote')
  @ApiOperation({ summary: 'Get swap quote' })
  @ApiResponse({ status: 200, description: 'Quote retrieved successfully' })
  async getQuote(
    @Query('inputMint') inputMint: string,
    @Query('outputMint') outputMint: string,
    @Query('amount') amount: string,
    @Query('slippageBps') slippageBps?: number,
  ) {
    return this.swapsService.getQuote({
      inputMint,
      outputMint,
      amount,
      slippageBps: slippageBps ? Number(slippageBps) : undefined,
    });
  }

  @Post('quote')
  @ApiOperation({ summary: 'Get swap quote (POST)' })
  @ApiResponse({ status: 200, description: 'Quote retrieved successfully' })
  async getQuotePost(@Body() quoteParams: QuoteParams) {
    return this.swapsService.getQuote(quoteParams);
  }

  @Post('transaction')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get swap transaction' })
  @ApiResponse({ status: 200, description: 'Swap transaction created' })
  async getSwapTransaction(
    @CurrentUser('pubkey') userPublicKey: string,
    @Body() swapParams: Omit<SwapParams, 'userPublicKey'>,
  ) {
    return this.swapsService.getSwapTransaction({
      ...swapParams,
      userPublicKey,
    });
  }

  @Post('execute')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Execute swap (deprecated, use /transaction)' })
  async executeSwap(
    @CurrentUser('pubkey') userPublicKey: string,
    @Body() body: { quoteResponse: any },
  ) {
    return this.swapsService.getSwapTransaction({
      quoteResponse: body.quoteResponse,
      userPublicKey,
    });
  }

  @Get('tokens')
  @ApiOperation({ summary: 'Get list of swappable tokens' })
  @ApiResponse({ status: 200, description: 'Token list retrieved' })
  async getTokenList(@Query('refresh') refresh?: boolean) {
    return this.swapsService.getTokenList(refresh === true);
  }

  @Get('tokens/search')
  @ApiOperation({ summary: 'Search tokens' })
  async searchTokens(@Query('q') query: string) {
    return this.swapsService.searchTokens(query);
  }

  @Get('tokens/popular')
  @ApiOperation({ summary: 'Get popular tokens' })
  async getPopularTokens() {
    return this.swapsService.getPopularTokens();
  }

  @Get('tokens/:mint')
  @ApiOperation({ summary: 'Get token by mint address' })
  async getToken(@Query('mint') mint: string) {
    return this.swapsService.getTokenByMint(mint);
  }

  @Post('price-impact')
  @ApiOperation({ summary: 'Calculate price impact for swap' })
  async getPriceImpact(@Body() quoteParams: QuoteParams) {
    return this.swapsService.getPriceImpact(quoteParams);
  }

  @Post('compare-routes')
  @ApiOperation({ summary: 'Compare different swap routes' })
  async compareRoutes(@Body() quoteParams: QuoteParams) {
    return this.swapsService.compareRoutes(quoteParams);
  }

  @Post('estimate-fee')
  @ApiOperation({ summary: 'Estimate swap fees' })
  async estimateFee(@Body() quoteParams: QuoteParams) {
    return this.swapsService.estimateSwapFee(quoteParams);
  }

  @Post('cache/clear')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Clear token cache' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async clearCache() {
    this.swapsService.clearCache();
  }
}
