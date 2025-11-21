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
import { Merchant } from '../merchants/merchant.entity';

export enum InvoiceStatus {
  PENDING = 'pending',
  PAID = 'paid',
  EXPIRED = 'expired',
  REFUNDED = 'refunded',
  CANCELLED = 'cancelled',
}

@Entity('invoices')
@Index(['merchantId', 'createdAt'])
@Index(['status', 'createdAt'])
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  merchantId: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  invoiceId: string;

  @Column({ type: 'decimal', precision: 20, scale: 9 })
  amount: string;

  @Column({ type: 'varchar', length: 64 })
  mint: string;

  @Column({
    type: 'enum',
    enum: InvoiceStatus,
    default: InvoiceStatus.PENDING,
  })
  status: InvoiceStatus;

  @Index()
  @Column({ type: 'varchar', length: 64 })
  reference: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  label: string;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'text', nullable: true })
  memo: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  customerPubkey: string;

  @Column({ type: 'varchar', length: 128, nullable: true })
  txSignature: string;

  @Column({ type: 'text', nullable: true })
  solanaPayUrl: string;

  @Column({ type: 'decimal', precision: 20, scale: 9, nullable: true })
  feePaid: string;

  @Column({ type: 'decimal', precision: 20, scale: 9, nullable: true })
  netAmount: string;

  @Column({ type: 'jsonb', nullable: true })
  items: {
    name: string;
    description?: string;
    quantity: number;
    price: string;
  }[];

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    orderId?: string;
    customerId?: string;
    [key: string]: any;
  };

  @Column({ type: 'varchar', length: 255, nullable: true })
  webhookUrl: string;

  @Column({ type: 'boolean', default: false })
  webhookSent: boolean;

  @Column({ type: 'int', default: 0 })
  webhookAttempts: number;

  @Column({ type: 'timestamp', nullable: true })
  paidAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  refundedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Merchant, (merchant) => merchant.invoices)
  @JoinColumn({ name: 'merchantId' })
  merchant: Merchant;
}
