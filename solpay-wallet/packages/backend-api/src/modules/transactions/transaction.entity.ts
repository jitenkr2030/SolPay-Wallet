import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Wallet } from '../wallets/wallet.entity';

export enum TransactionType {
  SEND = 'send',
  RECEIVE = 'receive',
  SWAP = 'swap',
  PAYMENT = 'payment',
  REFUND = 'refund',
  FEE = 'fee',
}

export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('transactions')
@Index(['userId', 'createdAt'])
@Index(['walletId', 'createdAt'])
@Index(['signature'], { unique: true })
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid' })
  walletId: string;

  @Index()
  @Column({ type: 'varchar', length: 128 })
  signature: string;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  type: TransactionType;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  status: TransactionStatus;

  @Column({ type: 'varchar', length: 64 })
  fromAddress: string;

  @Column({ type: 'varchar', length: 64 })
  toAddress: string;

  @Column({ type: 'varchar', length: 64 })
  mint: string;

  @Column({ type: 'decimal', precision: 20, scale: 9 })
  amount: string;

  @Column({ type: 'decimal', precision: 20, scale: 9, default: 0 })
  fee: string;

  @Column({ type: 'int', nullable: true })
  slot: number;

  @Column({ type: 'int', nullable: true })
  blockTime: number;

  @Column({ type: 'text', nullable: true })
  memo: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  label: string;

  @Column({ type: 'jsonb', nullable: true })
  swapInfo: {
    inputMint: string;
    outputMint: string;
    inputAmount: string;
    outputAmount: string;
    priceImpact: number;
    slippage: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  paymentInfo: {
    invoiceId?: string;
    merchantId?: string;
    reference?: string;
  };

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'timestamp', nullable: true })
  confirmedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.transactions)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Wallet, (wallet) => wallet.transactions)
  @JoinColumn({ name: 'walletId' })
  wallet: Wallet;
}
