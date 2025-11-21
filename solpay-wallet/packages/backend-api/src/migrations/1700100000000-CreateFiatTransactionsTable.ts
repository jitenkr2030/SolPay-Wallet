import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateFiatTransactionsTable1700100000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'fiat_transactions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
          },
          {
            name: 'provider',
            type: 'enum',
            enum: ['stripe', 'ramp', 'moonpay'],
          },
          {
            name: 'type',
            type: 'enum',
            enum: ['on_ramp', 'off_ramp'],
          },
          {
            name: 'status',
            type: 'enum',
            enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
            default: "'pending'",
          },
          {
            name: 'fiat_amount',
            type: 'decimal',
            precision: 12,
            scale: 2,
          },
          {
            name: 'fiat_currency',
            type: 'enum',
            enum: ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD'],
          },
          {
            name: 'crypto_amount',
            type: 'decimal',
            precision: 18,
            scale: 8,
            isNullable: true,
          },
          {
            name: 'crypto_currency',
            type: 'varchar',
            default: "'SOL'",
          },
          {
            name: 'fees',
            type: 'decimal',
            precision: 12,
            scale: 2,
            default: 0,
          },
          {
            name: 'exchange_rate',
            type: 'decimal',
            precision: 12,
            scale: 6,
            isNullable: true,
          },
          {
            name: 'wallet_address',
            type: 'varchar',
          },
          {
            name: 'provider_tx_id',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'tx_signature',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'payment_url',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'return_url',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'cancel_url',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'failure_reason',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'metadata',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'webhook_received',
            type: 'boolean',
            default: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'completed_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'expires_at',
            type: 'timestamp',
            isNullable: true,
          },
        ],
      }),
      true,
    );

    // Add foreign key to users table
    await queryRunner.createForeignKey(
      'fiat_transactions',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      }),
    );

    // Create indexes for better query performance
    await queryRunner.query(
      `CREATE INDEX "IDX_fiat_transactions_user_id" ON "fiat_transactions" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fiat_transactions_status" ON "fiat_transactions" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fiat_transactions_provider" ON "fiat_transactions" ("provider")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fiat_transactions_type" ON "fiat_transactions" ("type")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fiat_transactions_provider_tx_id" ON "fiat_transactions" ("provider_tx_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fiat_transactions_created_at" ON "fiat_transactions" ("created_at" DESC)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('fiat_transactions');
  }
}
