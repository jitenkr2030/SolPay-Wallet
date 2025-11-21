import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { Invoice, InvoiceStatus } from './invoice.entity';
import { Merchant } from '../merchants/merchant.entity';
import { CreateInvoiceDto, UpdateInvoiceDto, GetInvoicesQueryDto, VerifyPaymentDto } from './dto/invoice.dto';
import {
  NotFoundException,
  ConflictException,
  InvoiceExpiredException,
} from '../../common/exceptions';
import { v4 as uuidv4 } from 'uuid';
import { Keypair, Connection, PublicKey } from '@solana/web3.js';
import { ConfigService } from '@nestjs/config';
import { TransactionMonitorService } from '../websockets/transaction-monitor.service';
import { WebSocketGateway } from '../websockets/websocket.gateway';
import * as crypto from 'crypto';

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);
  private connection: Connection;

  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    @InjectRepository(Merchant)
    private readonly merchantRepository: Repository<Merchant>,
    private readonly configService: ConfigService,
    private readonly transactionMonitor: TransactionMonitorService,
    private readonly websocketGateway: WebSocketGateway,
  ) {
    const rpcUrl = this.configService.get<string>('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    this.connection = new Connection(rpcUrl, 'confirmed');
  }

  async create(merchantId: string, dto: CreateInvoiceDto): Promise<Invoice> {
    this.logger.log(`Creating invoice for merchant: ${merchantId}`);

    // Verify merchant exists and is active
    const merchant = await this.merchantRepository.findOne({
      where: { id: merchantId },
    });

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    if (merchant.status !== 'active') {
      throw new ConflictException('Merchant account is not active');
    }

    // Generate unique reference for Solana Pay tracking
    const reference = Keypair.generate().publicKey.toBase58();
    const invoiceId = uuidv4();

    const expiresAt = dto.expiresInMinutes
      ? new Date(Date.now() + dto.expiresInMinutes * 60 * 1000)
      : new Date(Date.now() + 60 * 60 * 1000); // Default 1 hour

    const invoice = this.invoiceRepository.create({
      merchantId,
      invoiceId,
      amount: dto.amount,
      mint: dto.mint,
      reference,
      label: dto.label,
      message: dto.message,
      memo: dto.memo,
      items: dto.items,
      metadata: dto.metadata,
      webhookUrl: dto.webhookUrl,
      expiresAt,
      status: InvoiceStatus.PENDING,
    });

    // Generate Solana Pay URL
    invoice.solanaPayUrl = this.generateSolanaPayUrl(merchant, invoice);

    const savedInvoice = await this.invoiceRepository.save(invoice);
    this.logger.log(`Invoice created: ${savedInvoice.id}`);

    // Start monitoring for payment
    this.monitorPayment(savedInvoice.id, reference);

    return savedInvoice;
  }

  async findById(id: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id },
      relations: ['merchant'],
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID ${id} not found`);
    }

    return invoice;
  }

  async findByInvoiceId(invoiceId: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { invoiceId },
      relations: ['merchant'],
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with invoice ID ${invoiceId} not found`);
    }

    return invoice;
  }

  async findByReference(reference: string): Promise<Invoice | null> {
    return this.invoiceRepository.findOne({
      where: { reference },
      relations: ['merchant'],
    });
  }

  async findByMerchantId(
    merchantId: string,
    query?: GetInvoicesQueryDto,
  ): Promise<{ invoices: Invoice[]; total: number }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const where: FindOptionsWhere<Invoice> = { merchantId };

    if (query?.status) {
      where.status = query.status;
    }

    const [invoices, total] = await this.invoiceRepository.findAndCount({
      where,
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { invoices, total };
  }

  async update(id: string, dto: UpdateInvoiceDto): Promise<Invoice> {
    this.logger.log(`Updating invoice: ${id}`);

    const invoice = await this.findById(id);

    Object.assign(invoice, dto);
    return this.invoiceRepository.save(invoice);
  }

  async verifyPayment(dto: VerifyPaymentDto): Promise<Invoice> {
    this.logger.log(`Verifying payment for reference: ${dto.reference}`);

    const invoice = await this.findByReference(dto.reference);

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === InvoiceStatus.PAID) {
      return invoice; // Already paid
    }

    if (invoice.status === InvoiceStatus.EXPIRED) {
      throw new InvoiceExpiredException('Invoice has expired');
    }

    if (new Date() > invoice.expiresAt) {
      invoice.status = InvoiceStatus.EXPIRED;
      await this.invoiceRepository.save(invoice);
      throw new InvoiceExpiredException('Invoice has expired');
    }

    try {
      // Verify the transaction on-chain
      const tx = await this.connection.getParsedTransaction(dto.signature, {
        maxSupportedTransactionVersion: 0,
      });

      if (!tx) {
        throw new Error('Transaction not found');
      }

      // Verify transaction contains the reference
      const accountKeys = tx.transaction.message.accountKeys;
      const hasReference = accountKeys.some(
        key => key.pubkey.toString() === dto.reference,
      );

      if (!hasReference) {
        throw new Error('Transaction does not contain the correct reference');
      }

      // Mark invoice as paid
      invoice.status = InvoiceStatus.PAID;
      invoice.txSignature = dto.signature;
      invoice.paidAt = new Date();

      // Calculate fee and net amount
      const fee = tx.meta?.fee || 0;
      invoice.feePaid = (fee / 1e9).toString();
      invoice.netAmount = (parseFloat(invoice.amount) - parseFloat(invoice.feePaid)).toString();

      const updatedInvoice = await this.invoiceRepository.save(invoice);

      this.logger.log(`Invoice paid: ${id}`);

      // Send webhook notification
      if (invoice.webhookUrl) {
        this.sendWebhook(invoice);
      }

      return updatedInvoice;

    } catch (error) {
      this.logger.error(`Payment verification failed: ${error.message}`);
      throw new ConflictException(`Payment verification failed: ${error.message}`);
    }
  }

  async markAsExpired(id: string): Promise<Invoice> {
    this.logger.log(`Marking invoice as expired: ${id}`);

    const invoice = await this.findById(id);
    invoice.status = InvoiceStatus.EXPIRED;

    return this.invoiceRepository.save(invoice);
  }

  async cancel(id: string): Promise<Invoice> {
    this.logger.log(`Cancelling invoice: ${id}`);

    const invoice = await this.findById(id);

    if (invoice.status === InvoiceStatus.PAID) {
      throw new ConflictException('Cannot cancel a paid invoice');
    }

    invoice.status = InvoiceStatus.CANCELLED;
    return this.invoiceRepository.save(invoice);
  }

  async refund(id: string): Promise<Invoice> {
    this.logger.log(`Refunding invoice: ${id}`);

    const invoice = await this.findById(id);

    if (invoice.status !== InvoiceStatus.PAID) {
      throw new ConflictException('Can only refund paid invoices');
    }

    invoice.status = InvoiceStatus.REFUNDED;
    invoice.refundedAt = new Date();

    return this.invoiceRepository.save(invoice);
  }

  private generateSolanaPayUrl(merchant: Merchant, invoice: Invoice): string {
    const baseUrl = this.configService.get<string>('APP_URL') || 'http://localhost:3000';
    
    const params = new URLSearchParams({
      recipient: merchant.walletAddress,
      amount: invoice.amount,
      'spl-token': invoice.mint,
      reference: invoice.reference,
    });

    if (invoice.label) {
      params.append('label', invoice.label);
    }

    if (invoice.message) {
      params.append('message', invoice.message);
    }

    if (invoice.memo) {
      params.append('memo', invoice.memo);
    }

    return `solana:${merchant.walletAddress}?${params.toString()}`;
  }

  private async monitorPayment(invoiceId: string, reference: string): Promise<void> {
    this.logger.log(`Monitoring payment for invoice: ${invoiceId} via WebSocket`);

    try {
      // Use WebSocket transaction monitor instead of polling
      await this.transactionMonitor.monitorReference({
        reference,
        onTransaction: async (signature) => {
          this.logger.log(`Payment detected for invoice ${invoiceId}: ${signature}`);

          try {
            // Verify and update invoice
            await this.verifyPayment({
              reference,
              signature,
            });

            // Broadcast payment confirmation via WebSocket
            const invoice = await this.findById(invoiceId);
            this.websocketGateway.broadcastInvoicePaid(invoiceId, {
              signature,
              amount: invoice.amount,
              mint: invoice.mint,
              paidAt: invoice.paidAt,
            });
          } catch (error) {
            this.logger.error(`Error verifying payment for invoice ${invoiceId}: ${error.message}`);
          }
        },
        onError: (error) => {
          this.logger.error(`WebSocket monitoring error for invoice ${invoiceId}: ${error.message}`);
        },
      });

      this.logger.log(`WebSocket monitoring started for invoice: ${invoiceId}`);

      // Set up expiration check (no longer need continuous polling)
      setTimeout(async () => {
        try {
          const invoice = await this.invoiceRepository.findOne({
            where: { id: invoiceId },
          });

          if (invoice && invoice.status === InvoiceStatus.PENDING) {
            await this.markAsExpired(invoiceId);
            this.websocketGateway.broadcastInvoiceExpired(invoiceId);
            this.logger.log(`Invoice expired: ${invoiceId}`);
          }
        } catch (error) {
          this.logger.error(`Error checking invoice expiration: ${error.message}`);
        }
      }, invoice.expiresAt.getTime() - Date.now());

    } catch (error) {
      this.logger.error(`Failed to set up WebSocket monitoring: ${error.message}`);
      // Fallback to periodic checking if WebSocket fails
      this.fallbackPollingMonitor(invoiceId, reference);
    }
  }

  /**
   * Fallback polling monitor in case WebSocket fails
   */
  private async fallbackPollingMonitor(invoiceId: string, reference: string): Promise<void> {
    this.logger.warn(`Using fallback polling for invoice: ${invoiceId}`);

    const referencePubkey = new PublicKey(reference);
    
    const checkInterval = setInterval(async () => {
      try {
        const invoice = await this.invoiceRepository.findOne({
          where: { id: invoiceId },
        });

        if (!invoice || invoice.status !== InvoiceStatus.PENDING) {
          clearInterval(checkInterval);
          return;
        }

        if (new Date() > invoice.expiresAt) {
          await this.markAsExpired(invoiceId);
          clearInterval(checkInterval);
          return;
        }

        const signatures = await this.connection.getSignaturesForAddress(
          referencePubkey,
          { limit: 5 },
        );

        if (signatures.length > 0) {
          await this.verifyPayment({
            reference,
            signature: signatures[0].signature,
          });
          clearInterval(checkInterval);
        }

      } catch (error) {
        this.logger.error(`Error in fallback polling: ${error.message}`);
      }
    }, 5000);

    setTimeout(() => {
      clearInterval(checkInterval);
    }, 3600000);
  }

  private async sendWebhook(invoice: Invoice): Promise<void> {
    if (!invoice.webhookUrl) {
      return;
    }

    try {
      this.logger.log(`Sending webhook for invoice: ${invoice.id}`);

      const payload = {
        event: 'invoice.paid',
        invoice: {
          id: invoice.invoiceId,
          amount: invoice.amount,
          mint: invoice.mint,
          status: invoice.status,
          txSignature: invoice.txSignature,
          paidAt: invoice.paidAt,
          metadata: invoice.metadata,
        },
      };

      // In production, use a proper HTTP client with retries
      const response = await fetch(invoice.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        invoice.webhookSent = true;
        await this.invoiceRepository.save(invoice);
        this.logger.log(`Webhook sent successfully for invoice: ${invoice.id}`);
      } else {
        throw new Error(`Webhook returned status ${response.status}`);
      }

    } catch (error) {
      this.logger.error(`Failed to send webhook for invoice ${invoice.id}: ${error.message}`);
      
      invoice.webhookAttempts += 1;
      await this.invoiceRepository.save(invoice);

      // Retry logic would go here
    }
  }

  async getStats(merchantId: string): Promise<{
    totalInvoices: number;
    paidInvoices: number;
    pendingInvoices: number;
    totalRevenue: string;
    averageAmount: string;
  }> {
    const invoices = await this.invoiceRepository.find({
      where: { merchantId },
    });

    const paid = invoices.filter(inv => inv.status === InvoiceStatus.PAID);
    const pending = invoices.filter(inv => inv.status === InvoiceStatus.PENDING);

    const totalRevenue = paid.reduce((sum, inv) => {
      return sum + parseFloat(inv.amount);
    }, 0);

    const averageAmount = paid.length > 0 ? totalRevenue / paid.length : 0;

    return {
      totalInvoices: invoices.length,
      paidInvoices: paid.length,
      pendingInvoices: pending.length,
      totalRevenue: totalRevenue.toString(),
      averageAmount: averageAmount.toString(),
    };
  }

  async delete(id: string): Promise<void> {
    this.logger.log(`Deleting invoice: ${id}`);

    const invoice = await this.findById(id);
    await this.invoiceRepository.remove(invoice);

    this.logger.log(`Invoice deleted: ${id}`);
  }
}
