import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Between, In } from 'typeorm';
import { Transaction, TransactionType, TransactionStatus } from './transaction.entity';
import { CreateTransactionDto, GetTransactionsQueryDto } from './dto/transaction.dto';
import { NotFoundException } from '../../common/exceptions';
import { Connection, PublicKey } from '@solana/web3.js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);
  private connection: Connection;

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly configService: ConfigService,
  ) {
    const rpcUrl = this.configService.get<string>('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    this.connection = new Connection(rpcUrl, 'confirmed');
  }

  async create(userId: string, walletId: string, dto: CreateTransactionDto): Promise<Transaction> {
    this.logger.log(`Recording transaction: ${dto.signature}`);

    const transaction = this.transactionRepository.create({
      ...dto,
      userId,
      walletId,
      status: TransactionStatus.PENDING,
    });

    const savedTransaction = await this.transactionRepository.save(transaction);
    this.logger.log(`Transaction recorded: ${savedTransaction.id}`);

    // Start monitoring for confirmation
    this.monitorTransaction(savedTransaction.id, dto.signature);

    return savedTransaction;
  }

  async findById(id: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id },
      relations: ['user', 'wallet'],
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }

    return transaction;
  }

  async findBySignature(signature: string): Promise<Transaction | null> {
    return this.transactionRepository.findOne({
      where: { signature },
      relations: ['user', 'wallet'],
    });
  }

  async findByUserId(
    userId: string,
    query?: GetTransactionsQueryDto,
  ): Promise<{ transactions: Transaction[]; total: number }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const where: FindOptionsWhere<Transaction> = { userId };

    if (query?.type) {
      where.type = query.type;
    }

    if (query?.status) {
      where.status = query.status;
    }

    if (query?.walletId) {
      where.walletId = query.walletId;
    }

    const [transactions, total] = await this.transactionRepository.findAndCount({
      where,
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
      relations: ['wallet'],
    });

    return { transactions, total };
  }

  async findByWalletId(
    walletId: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ transactions: Transaction[]; total: number }> {
    const [transactions, total] = await this.transactionRepository.findAndCount({
      where: { walletId },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { transactions, total };
  }

  async updateStatus(id: string, status: TransactionStatus, errorMessage?: string): Promise<Transaction> {
    this.logger.log(`Updating transaction ${id} status to ${status}`);

    const transaction = await this.findById(id);
    transaction.status = status;

    if (status === TransactionStatus.CONFIRMED) {
      transaction.confirmedAt = new Date();
    }

    if (errorMessage) {
      transaction.errorMessage = errorMessage;
    }

    return this.transactionRepository.save(transaction);
  }

  private async monitorTransaction(transactionId: string, signature: string): Promise<void> {
    this.logger.log(`Monitoring transaction: ${signature}`);

    try {
      // Poll for confirmation (in production, use websockets)
      const maxAttempts = 30;
      let attempts = 0;

      const checkConfirmation = async () => {
        if (attempts >= maxAttempts) {
          await this.updateStatus(
            transactionId,
            TransactionStatus.FAILED,
            'Transaction confirmation timeout',
          );
          return;
        }

        attempts++;

        const status = await this.connection.getSignatureStatus(signature);

        if (status.value?.confirmationStatus === 'confirmed' || status.value?.confirmationStatus === 'finalized') {
          // Get full transaction details
          const tx = await this.connection.getParsedTransaction(signature, {
            maxSupportedTransactionVersion: 0,
          });

          const transaction = await this.findById(transactionId);
          transaction.status = TransactionStatus.CONFIRMED;
          transaction.confirmedAt = new Date();
          transaction.slot = tx?.slot;
          transaction.blockTime = tx?.blockTime;

          await this.transactionRepository.save(transaction);
          this.logger.log(`Transaction confirmed: ${signature}`);

        } else if (status.value?.err) {
          await this.updateStatus(
            transactionId,
            TransactionStatus.FAILED,
            JSON.stringify(status.value.err),
          );
          this.logger.error(`Transaction failed: ${signature}`);

        } else {
          // Still pending, check again in 2 seconds
          setTimeout(checkConfirmation, 2000);
        }
      };

      // Start checking after 1 second
      setTimeout(checkConfirmation, 1000);

    } catch (error) {
      this.logger.error(`Error monitoring transaction ${signature}: ${error.message}`);
      await this.updateStatus(
        transactionId,
        TransactionStatus.FAILED,
        `Monitoring error: ${error.message}`,
      );
    }
  }

  async getStats(userId: string): Promise<{
    totalTransactions: number;
    totalSent: number;
    totalReceived: number;
    totalVolume: string;
  }> {
    const transactions = await this.transactionRepository.find({
      where: { userId, status: TransactionStatus.CONFIRMED },
    });

    const sent = transactions.filter(tx => tx.type === TransactionType.SEND);
    const received = transactions.filter(tx => tx.type === TransactionType.RECEIVE);

    const totalVolume = transactions.reduce((sum, tx) => {
      return sum + parseFloat(tx.amount);
    }, 0);

    return {
      totalTransactions: transactions.length,
      totalSent: sent.length,
      totalReceived: received.length,
      totalVolume: totalVolume.toString(),
    };
  }

  async getRecentTransactions(userId: string, limit: number = 5): Promise<Transaction[]> {
    return this.transactionRepository.find({
      where: { userId },
      take: limit,
      order: { createdAt: 'DESC' },
      relations: ['wallet'],
    });
  }

  async searchTransactions(
    userId: string,
    searchTerm: string,
  ): Promise<Transaction[]> {
    const qb = this.transactionRepository.createQueryBuilder('transaction');
    
    return qb
      .where('transaction.userId = :userId', { userId })
      .andWhere(
        '(transaction.signature LIKE :search OR transaction.toAddress LIKE :search OR transaction.fromAddress LIKE :search OR transaction.memo LIKE :search)',
        { search: `%${searchTerm}%` },
      )
      .orderBy('transaction.createdAt', 'DESC')
      .limit(50)
      .getMany();
  }

  async getTransactionsByDateRange(
    userId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Transaction[]> {
    return this.transactionRepository.find({
      where: {
        userId,
        createdAt: Between(startDate, endDate),
      },
      order: { createdAt: 'DESC' },
    });
  }

  async exportTransactions(userId: string): Promise<any[]> {
    const transactions = await this.transactionRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    return transactions.map(tx => ({
      signature: tx.signature,
      type: tx.type,
      status: tx.status,
      from: tx.fromAddress,
      to: tx.toAddress,
      amount: tx.amount,
      mint: tx.mint,
      fee: tx.fee,
      memo: tx.memo,
      date: tx.createdAt,
      confirmedAt: tx.confirmedAt,
    }));
  }

  async delete(id: string): Promise<void> {
    this.logger.log(`Deleting transaction: ${id}`);

    const transaction = await this.findById(id);
    await this.transactionRepository.remove(transaction);

    this.logger.log(`Transaction deleted: ${id}`);
  }
}
