import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Connection, PublicKey, AccountChangeCallback, ConfirmedSignatureInfo } from '@solana/web3.js';
import { EventEmitter2 } from '@nestjs/event-emitter';

export interface TransactionMonitorOptions {
  reference: string;
  onTransaction: (signature: string, reference: string) => void;
  onError?: (error: Error) => void;
}

export interface MonitoredTransaction {
  reference: string;
  callback: (signature: string) => void;
  errorCallback?: (error: Error) => void;
  subscriptionId?: number;
  timeout?: NodeJS.Timeout;
}

@Injectable()
export class TransactionMonitorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TransactionMonitorService.name);
  private connection: Connection;
  private wsConnection: Connection;
  private monitoredTransactions: Map<string, MonitoredTransaction>;
  private reconnectInterval?: NodeJS.Timeout;
  private isConnected: boolean = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {
    const rpcUrl = this.configService.get<string>('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const wsUrl = this.configService.get<string>('SOLANA_WS_URL') || 'wss://api.mainnet-beta.solana.com';

    this.connection = new Connection(rpcUrl, {
      commitment: 'confirmed',
      wsEndpoint: wsUrl,
    });

    this.wsConnection = new Connection(wsUrl, 'confirmed');
    this.monitoredTransactions = new Map();
  }

  async onModuleInit() {
    this.logger.log('Initializing WebSocket Transaction Monitor');
    await this.connect();
    this.setupReconnection();
  }

  async onModuleDestroy() {
    this.logger.log('Shutting down WebSocket Transaction Monitor');
    this.cleanup();
  }

  private async connect(): Promise<void> {
    try {
      // Test WebSocket connection
      const version = await this.wsConnection.getVersion();
      this.isConnected = true;
      this.logger.log(`WebSocket connected to Solana (version: ${version['solana-core']})`);
    } catch (error) {
      this.isConnected = false;
      this.logger.error(`Failed to connect to Solana WebSocket: ${error.message}`);
    }
  }

  private setupReconnection(): void {
    this.reconnectInterval = setInterval(async () => {
      if (!this.isConnected) {
        this.logger.warn('WebSocket disconnected, attempting to reconnect...');
        await this.connect();
      }
    }, 30000); // Check every 30 seconds
  }

  private cleanup(): void {
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
    }

    // Clean up all monitored transactions
    this.monitoredTransactions.forEach((monitored) => {
      if (monitored.subscriptionId !== undefined) {
        this.wsConnection.removeAccountChangeListener(monitored.subscriptionId);
      }
      if (monitored.timeout) {
        clearTimeout(monitored.timeout);
      }
    });

    this.monitoredTransactions.clear();
  }

  /**
   * Monitor a specific reference public key for transactions
   */
  async monitorReference(options: TransactionMonitorOptions): Promise<string> {
    const { reference, onTransaction, onError } = options;

    this.logger.log(`Starting to monitor reference: ${reference}`);

    try {
      const referencePubkey = new PublicKey(reference);

      // Store in monitored transactions map
      const monitorId = `${reference}-${Date.now()}`;
      
      const monitored: MonitoredTransaction = {
        reference,
        callback: onTransaction,
        errorCallback: onError,
      };

      // Subscribe to account changes (will trigger when account receives lamports)
      const subscriptionId = this.wsConnection.onAccountChange(
        referencePubkey,
        async (accountInfo, context) => {
          this.logger.log(`Account change detected for reference: ${reference}`);

          try {
            // Get recent signatures for this account
            const signatures = await this.connection.getSignaturesForAddress(
              referencePubkey,
              { limit: 1 },
            );

            if (signatures.length > 0) {
              const signature = signatures[0].signature;
              this.logger.log(`Transaction found: ${signature} for reference: ${reference}`);

              // Emit event for invoice service
              this.eventEmitter.emit('transaction.detected', {
                reference,
                signature,
                timestamp: new Date(),
              });

              // Call callback
              monitored.callback(signature);

              // Stop monitoring this reference
              this.stopMonitoring(monitorId);
            }
          } catch (error) {
            this.logger.error(`Error processing account change: ${error.message}`);
            if (monitored.errorCallback) {
              monitored.errorCallback(error);
            }
          }
        },
        'confirmed',
      );

      monitored.subscriptionId = subscriptionId;

      // Set timeout for monitoring (default 1 hour)
      const timeout = setTimeout(() => {
        this.logger.log(`Monitoring timeout for reference: ${reference}`);
        this.stopMonitoring(monitorId);
      }, 3600000); // 1 hour

      monitored.timeout = timeout;

      this.monitoredTransactions.set(monitorId, monitored);

      this.logger.log(`Now monitoring ${this.monitoredTransactions.size} references`);

      return monitorId;
    } catch (error) {
      this.logger.error(`Failed to monitor reference ${reference}: ${error.message}`);
      if (onError) {
        onError(error);
      }
      throw error;
    }
  }

  /**
   * Stop monitoring a specific reference
   */
  stopMonitoring(monitorId: string): void {
    const monitored = this.monitoredTransactions.get(monitorId);

    if (monitored) {
      if (monitored.subscriptionId !== undefined) {
        this.wsConnection.removeAccountChangeListener(monitored.subscriptionId);
        this.logger.log(`Removed subscription for monitor: ${monitorId}`);
      }

      if (monitored.timeout) {
        clearTimeout(monitored.timeout);
      }

      this.monitoredTransactions.delete(monitorId);
      this.logger.log(`Stopped monitoring ${monitorId}. Active monitors: ${this.monitoredTransactions.size}`);
    }
  }

  /**
   * Get transaction confirmation status
   */
  async getTransactionStatus(signature: string): Promise<{
    confirmed: boolean;
    finalized: boolean;
    slot?: number;
    confirmations?: number;
  }> {
    try {
      const status = await this.connection.getSignatureStatus(signature, {
        searchTransactionHistory: true,
      });

      if (!status || !status.value) {
        return {
          confirmed: false,
          finalized: false,
        };
      }

      return {
        confirmed: status.value.confirmationStatus === 'confirmed' || status.value.confirmationStatus === 'finalized',
        finalized: status.value.confirmationStatus === 'finalized',
        slot: status.value.slot,
        confirmations: status.value.confirmations,
      };
    } catch (error) {
      this.logger.error(`Failed to get transaction status: ${error.message}`);
      throw error;
    }
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForConfirmation(
    signature: string,
    commitment: 'processed' | 'confirmed' | 'finalized' = 'confirmed',
    timeout: number = 60000,
  ): Promise<boolean> {
    this.logger.log(`Waiting for transaction confirmation: ${signature}`);

    try {
      const result = await Promise.race([
        this.connection.confirmTransaction(signature, commitment),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Transaction confirmation timeout')), timeout),
        ),
      ]);

      this.logger.log(`Transaction confirmed: ${signature}`);
      return true;
    } catch (error) {
      this.logger.error(`Transaction confirmation failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Get recent transactions for an address
   */
  async getRecentTransactions(
    address: string,
    limit: number = 10,
  ): Promise<ConfirmedSignatureInfo[]> {
    try {
      const pubkey = new PublicKey(address);
      const signatures = await this.connection.getSignaturesForAddress(pubkey, { limit });
      return signatures;
    } catch (error) {
      this.logger.error(`Failed to get recent transactions: ${error.message}`);
      throw error;
    }
  }

  /**
   * Subscribe to all account changes for a wallet
   */
  subscribeToWallet(
    walletAddress: string,
    callback: (signature: string) => void,
  ): number {
    try {
      const pubkey = new PublicKey(walletAddress);

      const subscriptionId = this.wsConnection.onAccountChange(
        pubkey,
        async (accountInfo, context) => {
          this.logger.log(`Wallet activity detected: ${walletAddress}`);

          // Get latest transaction
          const signatures = await this.connection.getSignaturesForAddress(pubkey, { limit: 1 });

          if (signatures.length > 0) {
            callback(signatures[0].signature);
          }
        },
        'confirmed',
      );

      this.logger.log(`Subscribed to wallet: ${walletAddress}`);
      return subscriptionId;
    } catch (error) {
      this.logger.error(`Failed to subscribe to wallet: ${error.message}`);
      throw error;
    }
  }

  /**
   * Unsubscribe from account changes
   */
  async unsubscribeFromWallet(subscriptionId: number): Promise<void> {
    try {
      await this.wsConnection.removeAccountChangeListener(subscriptionId);
      this.logger.log(`Unsubscribed from wallet (subscription: ${subscriptionId})`);
    } catch (error) {
      this.logger.error(`Failed to unsubscribe: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get connection health status
   */
  getHealthStatus(): {
    isConnected: boolean;
    activeMonitors: number;
  } {
    return {
      isConnected: this.isConnected,
      activeMonitors: this.monitoredTransactions.size,
    };
  }
}
