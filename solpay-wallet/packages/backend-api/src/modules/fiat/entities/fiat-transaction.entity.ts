import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';
import {
  FiatProvider,
  FiatTransactionType,
  FiatTransactionStatus,
  FiatCurrency,
} from '../dto/fiat.dto';

@Entity('fiat_transactions')
export class FiatTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    type: 'enum',
    enum: FiatProvider,
  })
  provider: FiatProvider;

  @Column({
    type: 'enum',
    enum: FiatTransactionType,
  })
  type: FiatTransactionType;

  @Column({
    type: 'enum',
    enum: FiatTransactionStatus,
    default: FiatTransactionStatus.PENDING,
  })
  status: FiatTransactionStatus;

  @Column({ type: 'decimal', precision: 12, scale: 2, name: 'fiat_amount' })
  fiatAmount: string;

  @Column({
    type: 'enum',
    enum: FiatCurrency,
    name: 'fiat_currency',
  })
  fiatCurrency: FiatCurrency;

  @Column({ type: 'decimal', precision: 18, scale: 8, name: 'crypto_amount', nullable: true })
  cryptoAmount: string;

  @Column({ name: 'crypto_currency', default: 'SOL' })
  cryptoCurrency: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  fees: string;

  @Column({ type: 'decimal', precision: 12, scale: 6, name: 'exchange_rate', nullable: true })
  exchangeRate: string;

  @Column({ name: 'wallet_address' })
  walletAddress: string;

  @Column({ name: 'provider_tx_id', nullable: true })
  providerTxId: string;

  @Column({ name: 'tx_signature', nullable: true })
  txSignature: string;

  @Column({ name: 'payment_url', nullable: true, type: 'text' })
  paymentUrl: string;

  @Column({ name: 'return_url', nullable: true })
  returnUrl: string;

  @Column({ name: 'cancel_url', nullable: true })
  cancelUrl: string;

  @Column({ name: 'failure_reason', nullable: true, type: 'text' })
  failureReason: string;

  @Column({ type: 'json', nullable: true })
  metadata: any;

  @Column({ name: 'webhook_received', default: false })
  webhookReceived: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'completed_at', nullable: true })
  completedAt: Date;

  @Column({ name: 'expires_at', nullable: true })
  expiresAt: Date;
}
