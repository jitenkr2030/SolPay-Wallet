import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Transaction } from '../transactions/transaction.entity';

export enum WalletStatus {
  ACTIVE = 'active',
  FROZEN = 'frozen',
  CLOSED = 'closed',
}

export enum Network {
  MAINNET = 'mainnet-beta',
  DEVNET = 'devnet',
  TESTNET = 'testnet',
}

@Entity('wallets')
@Index(['userId', 'network'])
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Index()
  @Column({ type: 'varchar', length: 64 })
  address: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  label: string;

  @Column({
    type: 'enum',
    enum: Network,
    default: Network.MAINNET,
  })
  network: Network;

  @Column({
    type: 'enum',
    enum: WalletStatus,
    default: WalletStatus.ACTIVE,
  })
  status: WalletStatus;

  @Column({ type: 'boolean', default: false })
  isPrimary: boolean;

  @Column({ type: 'jsonb', nullable: true })
  balances: {
    mint: string;
    amount: string;
    decimals: number;
    uiAmount: number;
    symbol?: string;
    lastUpdated: Date;
  }[];

  @Column({ type: 'jsonb', nullable: true })
  tokens: {
    mint: string;
    tokenAccount: string;
    amount: string;
    decimals: number;
    uiAmount: number;
    symbol?: string;
    name?: string;
    logoUri?: string;
  }[];

  @Column({ type: 'jsonb', nullable: true })
  nfts: {
    mint: string;
    name: string;
    symbol: string;
    uri: string;
    image?: string;
    collection?: string;
  }[];

  @Column({ type: 'timestamp', nullable: true })
  lastSyncedAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.wallets)
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => Transaction, (transaction) => transaction.wallet)
  transactions: Transaction[];
}
