import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1700000000000 implements MigrationInterface {
  name = 'InitialMigration1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
      CREATE TYPE "wallet_type_enum" AS ENUM('custodial', 'non-custodial')
    `);
    await queryRunner.query(`
      CREATE TYPE "kyc_status_enum" AS ENUM('none', 'pending', 'basic', 'premium', 'rejected')
    `);
    await queryRunner.query(`
      CREATE TYPE "user_role_enum" AS ENUM('user', 'merchant', 'admin')
    `);
    await queryRunner.query(`
      CREATE TYPE "wallet_status_enum" AS ENUM('active', 'frozen', 'closed')
    `);
    await queryRunner.query(`
      CREATE TYPE "network_enum" AS ENUM('mainnet-beta', 'devnet', 'testnet')
    `);
    await queryRunner.query(`
      CREATE TYPE "transaction_type_enum" AS ENUM('send', 'receive', 'swap', 'payment', 'refund', 'fee')
    `);
    await queryRunner.query(`
      CREATE TYPE "transaction_status_enum" AS ENUM('pending', 'confirmed', 'failed', 'cancelled')
    `);
    await queryRunner.query(`
      CREATE TYPE "invoice_status_enum" AS ENUM('pending', 'paid', 'expired', 'refunded', 'cancelled')
    `);
    await queryRunner.query(`
      CREATE TYPE "merchant_status_enum" AS ENUM('active', 'suspended', 'closed')
    `);
    await queryRunner.query(`
      CREATE TYPE "verification_status_enum" AS ENUM('unverified', 'pending', 'verified', 'rejected')
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "walletType" "wallet_type_enum" NOT NULL DEFAULT 'non-custodial',
        "pubkey" varchar(64) NOT NULL UNIQUE,
        "email" varchar(255),
        "phone" varchar(20),
        "username" varchar(100),
        "fullName" varchar(255),
        "encryptedPrivateKey" text,
        "kycStatus" "kyc_status_enum" NOT NULL DEFAULT 'none',
        "kycData" jsonb,
        "role" "user_role_enum" NOT NULL DEFAULT 'user',
        "isActive" boolean NOT NULL DEFAULT true,
        "emailVerified" boolean NOT NULL DEFAULT false,
        "phoneVerified" boolean NOT NULL DEFAULT false,
        "twoFactorEnabled" boolean NOT NULL DEFAULT false,
        "twoFactorSecret" varchar(255),
        "preferences" jsonb,
        "metadata" jsonb,
        "lastLoginAt" timestamp,
        "lastLoginIp" varchar(45),
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);

    // Create indexes for users
    await queryRunner.query(`CREATE INDEX "idx_users_email" ON "users"("email") WHERE email IS NOT NULL`);
    await queryRunner.query(`CREATE INDEX "idx_users_phone" ON "users"("phone") WHERE phone IS NOT NULL`);
    await queryRunner.query(`CREATE INDEX "idx_users_pubkey" ON "users"("pubkey")`);

    // Create wallets table
    await queryRunner.query(`
      CREATE TABLE "wallets" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "address" varchar(64) NOT NULL,
        "label" varchar(100),
        "network" "network_enum" NOT NULL DEFAULT 'mainnet-beta',
        "status" "wallet_status_enum" NOT NULL DEFAULT 'active',
        "isPrimary" boolean NOT NULL DEFAULT false,
        "balances" jsonb,
        "tokens" jsonb,
        "nfts" jsonb,
        "lastSyncedAt" timestamp,
        "metadata" jsonb,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "fk_wallets_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`CREATE INDEX "idx_wallets_userId" ON "wallets"("userId")`);
    await queryRunner.query(`CREATE INDEX "idx_wallets_address" ON "wallets"("address")`);
    await queryRunner.query(`CREATE INDEX "idx_wallets_userId_network" ON "wallets"("userId", "network")`);

    // Create transactions table
    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "walletId" uuid NOT NULL,
        "signature" varchar(128) NOT NULL UNIQUE,
        "type" "transaction_type_enum" NOT NULL,
        "status" "transaction_status_enum" NOT NULL DEFAULT 'pending',
        "fromAddress" varchar(64) NOT NULL,
        "toAddress" varchar(64) NOT NULL,
        "mint" varchar(64) NOT NULL,
        "amount" decimal(20,9) NOT NULL,
        "fee" decimal(20,9) NOT NULL DEFAULT 0,
        "slot" integer,
        "blockTime" integer,
        "memo" text,
        "label" varchar(255),
        "swapInfo" jsonb,
        "paymentInfo" jsonb,
        "errorMessage" text,
        "metadata" jsonb,
        "confirmedAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "fk_transactions_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_transactions_wallet" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`CREATE INDEX "idx_transactions_userId_createdAt" ON "transactions"("userId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_transactions_walletId_createdAt" ON "transactions"("walletId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_transactions_signature" ON "transactions"("signature")`);

    // Create merchants table
    await queryRunner.query(`
      CREATE TABLE "merchants" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "businessName" varchar(100) NOT NULL UNIQUE,
        "businessEmail" varchar(255),
        "businessPhone" varchar(20),
        "businessAddress" text,
        "businessType" varchar(100),
        "businessDescription" text,
        "website" varchar(255),
        "logoUrl" varchar(255),
        "walletAddress" varchar(64) NOT NULL UNIQUE,
        "apiKey" varchar(64) NOT NULL UNIQUE,
        "apiSecret" text,
        "status" "merchant_status_enum" NOT NULL DEFAULT 'active',
        "verificationStatus" "verification_status_enum" NOT NULL DEFAULT 'unverified',
        "verificationData" jsonb,
        "feePercentage" decimal(5,2) NOT NULL DEFAULT 0.5,
        "acceptedTokens" jsonb,
        "webhookConfig" jsonb,
        "settlementConfig" jsonb,
        "analytics" jsonb,
        "metadata" jsonb,
        "verifiedAt" timestamp,
        "lastActiveAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);

    // Create invoices table
    await queryRunner.query(`
      CREATE TABLE "invoices" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "merchantId" uuid NOT NULL,
        "invoiceId" varchar(64) NOT NULL UNIQUE,
        "amount" decimal(20,9) NOT NULL,
        "mint" varchar(64) NOT NULL,
        "status" "invoice_status_enum" NOT NULL DEFAULT 'pending',
        "reference" varchar(64) NOT NULL,
        "label" varchar(255),
        "message" text,
        "memo" text,
        "customerPubkey" varchar(64),
        "txSignature" varchar(128),
        "solanaPayUrl" text,
        "feePaid" decimal(20,9),
        "netAmount" decimal(20,9),
        "items" jsonb,
        "metadata" jsonb,
        "webhookUrl" varchar(255),
        "webhookSent" boolean NOT NULL DEFAULT false,
        "webhookAttempts" integer NOT NULL DEFAULT 0,
        "paidAt" timestamp,
        "expiresAt" timestamp,
        "refundedAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "fk_invoices_merchant" FOREIGN KEY ("merchantId") REFERENCES "merchants"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`CREATE INDEX "idx_invoices_merchantId_createdAt" ON "invoices"("merchantId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_invoices_status_createdAt" ON "invoices"("status", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_invoices_reference" ON "invoices"("reference")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "invoices"`);
    await queryRunner.query(`DROP TABLE "merchants"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TABLE "wallets"`);
    await queryRunner.query(`DROP TABLE "users"`);
    
    await queryRunner.query(`DROP TYPE "verification_status_enum"`);
    await queryRunner.query(`DROP TYPE "merchant_status_enum"`);
    await queryRunner.query(`DROP TYPE "invoice_status_enum"`);
    await queryRunner.query(`DROP TYPE "transaction_status_enum"`);
    await queryRunner.query(`DROP TYPE "transaction_type_enum"`);
    await queryRunner.query(`DROP TYPE "network_enum"`);
    await queryRunner.query(`DROP TYPE "wallet_status_enum"`);
    await queryRunner.query(`DROP TYPE "user_role_enum"`);
    await queryRunner.query(`DROP TYPE "kyc_status_enum"`);
    await queryRunner.query(`DROP TYPE "wallet_type_enum"`);
  }
}
