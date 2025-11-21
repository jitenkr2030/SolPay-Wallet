import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Headers,
  RawBodyRequest,
  Req,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { FiatService } from './fiat.service';
import {
  CreateOnRampDto,
  CreateOffRampDto,
  GetFiatQuoteDto,
  GetFiatTransactionsDto,
  FiatQuote,
  FiatTransactionResponse,
} from './dto/fiat.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../decorators/current-user.decorator';

@Controller('fiat')
export class FiatController {
  private readonly logger = new Logger(FiatController.name);

  constructor(private readonly fiatService: FiatService) {}

  @Get('quotes')
  async getQuotes(@Query() query: GetFiatQuoteDto): Promise<FiatQuote[]> {
    return this.fiatService.getQuotes(query);
  }

  @Post('on-ramp')
  @UseGuards(JwtAuthGuard)
  async createOnRamp(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateOnRampDto,
  ): Promise<FiatTransactionResponse> {
    return this.fiatService.createOnRamp(userId, dto);
  }

  @Post('off-ramp')
  @UseGuards(JwtAuthGuard)
  async createOffRamp(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateOffRampDto,
  ): Promise<FiatTransactionResponse> {
    return this.fiatService.createOffRamp(userId, dto);
  }

  @Get('transactions')
  @UseGuards(JwtAuthGuard)
  async getTransactions(
    @CurrentUser('userId') userId: string,
    @Query() query: GetFiatTransactionsDto,
  ): Promise<{
    transactions: FiatTransactionResponse[];
    total: number;
  }> {
    return this.fiatService.getTransactions(userId, query);
  }

  @Get('transactions/:id')
  @UseGuards(JwtAuthGuard)
  async getTransaction(@Param('id') id: string): Promise<FiatTransactionResponse> {
    return this.fiatService.getTransaction(id);
  }

  @Post('webhook/stripe')
  async handleStripeWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() req: RawBodyRequest<Request>,
  ): Promise<{ received: boolean }> {
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header');
    }

    try {
      const payload = req.rawBody?.toString() || '';
      await this.fiatService.handleStripeWebhook(signature, payload);
      return { received: true };
    } catch (error) {
      this.logger.error(`Stripe webhook error: ${error.message}`);
      throw new BadRequestException('Webhook processing failed');
    }
  }

  @Post('webhook/ramp')
  async handleRampWebhook(
    @Headers('x-webhook-signature') signature: string,
    @Body() body: any,
  ): Promise<{ received: boolean }> {
    try {
      await this.fiatService.handleRampWebhook(signature, body);
      return { received: true };
    } catch (error) {
      this.logger.error(`Ramp webhook error: ${error.message}`);
      throw new BadRequestException('Webhook processing failed');
    }
  }

  @Post('webhook/moonpay')
  async handleMoonPayWebhook(
    @Headers('moonpay-signature') signature: string,
    @Body() body: any,
  ): Promise<{ received: boolean }> {
    try {
      await this.fiatService.handleMoonPayWebhook(signature, body);
      return { received: true };
    } catch (error) {
      this.logger.error(`MoonPay webhook error: ${error.message}`);
      throw new BadRequestException('Webhook processing failed');
    }
  }
}
