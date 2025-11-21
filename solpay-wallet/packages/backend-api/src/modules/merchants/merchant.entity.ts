import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { Invoice } from '../invoices/invoice.entity';

export enum MerchantStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  CLOSED = 'closed',
}

export enum VerificationStatus {
  UNVERIFIED = 'unverified',
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

@Entity('merchants')
export class Merchant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  businessName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  businessEmail: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  businessPhone: string;

  @Column({ type: 'text', nullable: true })
  businessAddress: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  businessType: string;

  @Column({ type: 'text', nullable: true })
  businessDescription: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  logoUrl: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  walletAddress: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  apiKey: string;

  @Column({ type: 'text', nullable: true })
  apiSecret: string;

  @Column({
    type: 'enum',
    enum: MerchantStatus,
    default: MerchantStatus.ACTIVE,
  })
  status: MerchantStatus;

  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.UNVERIFIED,
  })
  verificationStatus: VerificationStatus;

  @Column({ type: 'jsonb', nullable: true })
  verificationData: {
    documentType?: string;
    documentNumber?: string;
    verifiedAt?: Date;
    rejectionReason?: string;
  };

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0.5 })
  feePercentage: string;

  @Column({ type: 'jsonb', nullable: true })
  acceptedTokens: string[];

  @Column({ type: 'jsonb', nullable: true })
  webhookConfig: {
    url: string;
    events: string[];
    secret?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  settlementConfig: {
    autoSettle: boolean;
    settlementSchedule: string;
    minimumAmount?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  analytics: {
    totalRevenue: string;
    totalTransactions: number;
    avgTransactionValue: string;
    lastTransactionAt?: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'timestamp', nullable: true })
  verifiedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastActiveAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @OneToMany(() => Invoice, (invoice) => invoice.merchant)
  invoices: Invoice[];
}
