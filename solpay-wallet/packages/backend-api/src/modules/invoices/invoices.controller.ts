import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto, UpdateInvoiceDto, GetInvoicesQueryDto, VerifyPaymentDto } from './dto/invoice.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { UserRole } from '../users/user.entity';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';

@ApiTags('invoices')
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new invoice (Merchant only)' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('merchantId') merchantId: string,
    @Body() createInvoiceDto: CreateInvoiceDto,
  ) {
    // merchantId should be fetched from user's merchant account
    return this.invoicesService.create(merchantId, createInvoiceDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all invoices for merchant' })
  async findAll(
    @CurrentUser('merchantId') merchantId: string,
    @Query() query: GetInvoicesQueryDto,
  ) {
    return this.invoicesService.findByMerchantId(merchantId, query);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get invoice statistics' })
  async getStats(@CurrentUser('merchantId') merchantId: string) {
    return this.invoicesService.getStats(merchantId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  async findOne(@Param('id') id: string) {
    return this.invoicesService.findById(id);
  }

  @Get('invoice/:invoiceId')
  @ApiOperation({ summary: 'Get invoice by invoice ID' })
  async findByInvoiceId(@Param('invoiceId') invoiceId: string) {
    return this.invoicesService.findByInvoiceId(invoiceId);
  }

  @Get('reference/:reference')
  @ApiOperation({ summary: 'Get invoice by reference' })
  async findByReference(@Param('reference') reference: string) {
    return this.invoicesService.findByReference(reference);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update invoice' })
  async update(
    @Param('id') id: string,
    @Body() updateInvoiceDto: UpdateInvoiceDto,
  ) {
    return this.invoicesService.update(id, updateInvoiceDto);
  }

  @Post('verify-payment')
  @ApiOperation({ summary: 'Verify payment for invoice' })
  async verifyPayment(@Body() verifyPaymentDto: VerifyPaymentDto) {
    return this.invoicesService.verifyPayment(verifyPaymentDto);
  }

  @Put(':id/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel invoice' })
  async cancel(@Param('id') id: string) {
    return this.invoicesService.cancel(id);
  }

  @Put(':id/refund')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refund invoice' })
  async refund(@Param('id') id: string) {
    return this.invoicesService.refund(id);
  }

  @Put(':id/expire')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark invoice as expired (Admin only)' })
  async markAsExpired(@Param('id') id: string) {
    return this.invoicesService.markAsExpired(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete invoice (Admin only)' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('id') id: string) {
    return this.invoicesService.delete(id);
  }

  // Webhook endpoint for payment notifications
  @Post('webhook/payment')
  @ApiOperation({ summary: 'Webhook for payment notifications' })
  @ApiHeader({ name: 'X-Signature', description: 'Webhook signature for verification' })
  async paymentWebhook(
    @Body() payload: { reference: string; signature: string },
  ) {
    return this.invoicesService.verifyPayment({
      reference: payload.reference,
      signature: payload.signature,
    });
  }
}
