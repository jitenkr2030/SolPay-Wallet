import { Injectable, OnModuleInit } from '@nestjs/common';
import * as promClient from 'prom-client';

@Injectable()
export class PrometheusService implements OnModuleInit {
  private readonly register: promClient.Registry;

  // HTTP Metrics
  public readonly httpRequestDuration: promClient.Histogram;
  public readonly httpRequestTotal: promClient.Counter;
  public readonly httpRequestErrors: promClient.Counter;

  // Fiat Transaction Metrics
  public readonly fiatTransactionTotal: promClient.Counter;
  public readonly fiatTransactionSuccess: promClient.Counter;
  public readonly fiatTransactionFailure: promClient.Counter;
  public readonly fiatTransactionDuration: promClient.Histogram;
  public readonly fiatProviderLatency: promClient.Histogram;
  public readonly fiatQuoteComparison: promClient.Histogram;
  public readonly fiatTransactionAmount: promClient.Histogram;
  public readonly fiatProviderAvailability: promClient.Gauge;

  // WebSocket Metrics
  public readonly wsActiveConnections: promClient.Gauge;
  public readonly wsConnectionTotal: promClient.Counter;
  public readonly wsDisconnectionTotal: promClient.Counter;
  public readonly wsMessagesSent: promClient.Counter;
  public readonly wsMessagesReceived: promClient.Counter;
  public readonly wsMessageDuration: promClient.Histogram;
  public readonly wsSubscriptions: promClient.Gauge;
  public readonly wsRoomSubscriptions: promClient.Gauge;
  public readonly wsAuthFailures: promClient.Counter;

  // Invoice Metrics
  public readonly invoiceCreated: promClient.Counter;
  public readonly invoicePaid: promClient.Counter;
  public readonly invoiceExpired: promClient.Counter;
  public readonly invoiceCancelled: promClient.Counter;
  public readonly invoicePaymentDuration: promClient.Histogram;

  // Transaction Monitor Metrics
  public readonly solanaSignatureMonitored: promClient.Gauge;
  public readonly solanaAccountMonitored: promClient.Gauge;
  public readonly solanaTransactionConfirmed: promClient.Counter;
  public readonly solanaTransactionFailed: promClient.Counter;
  public readonly solanaRpcLatency: promClient.Histogram;

  // Wallet Metrics
  public readonly walletCreated: promClient.Counter;
  public readonly walletBalanceUpdates: promClient.Counter;
  public readonly walletTransactionSent: promClient.Counter;
  public readonly walletTransactionReceived: promClient.Counter;

  // System Metrics
  public readonly databaseQueryDuration: promClient.Histogram;
  public readonly databaseConnectionPoolSize: promClient.Gauge;
  public readonly redisOperationDuration: promClient.Histogram;
  public readonly cacheHitRate: promClient.Gauge;

  constructor() {
    this.register = new promClient.Registry();

    // Enable default metrics (CPU, memory, etc.)
    promClient.collectDefaultMetrics({
      register: this.register,
      prefix: 'solpay_',
    });

    // HTTP Metrics
    this.httpRequestDuration = new promClient.Histogram({
      name: 'solpay_http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
      registers: [this.register],
    });

    this.httpRequestTotal = new promClient.Counter({
      name: 'solpay_http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      registers: [this.register],
    });

    this.httpRequestErrors = new promClient.Counter({
      name: 'solpay_http_request_errors_total',
      help: 'Total number of HTTP request errors',
      labelNames: ['method', 'route', 'error_type'],
      registers: [this.register],
    });

    // Fiat Transaction Metrics
    this.fiatTransactionTotal = new promClient.Counter({
      name: 'solpay_fiat_transactions_total',
      help: 'Total number of fiat transactions',
      labelNames: ['provider', 'type', 'currency', 'status'],
      registers: [this.register],
    });

    this.fiatTransactionSuccess = new promClient.Counter({
      name: 'solpay_fiat_transactions_success_total',
      help: 'Total number of successful fiat transactions',
      labelNames: ['provider', 'type', 'currency'],
      registers: [this.register],
    });

    this.fiatTransactionFailure = new promClient.Counter({
      name: 'solpay_fiat_transactions_failure_total',
      help: 'Total number of failed fiat transactions',
      labelNames: ['provider', 'type', 'currency', 'error_reason'],
      registers: [this.register],
    });

    this.fiatTransactionDuration = new promClient.Histogram({
      name: 'solpay_fiat_transaction_duration_seconds',
      help: 'Duration of fiat transactions from creation to completion',
      labelNames: ['provider', 'type'],
      buckets: [1, 5, 10, 30, 60, 120, 300, 600],
      registers: [this.register],
    });

    this.fiatProviderLatency = new promClient.Histogram({
      name: 'solpay_fiat_provider_latency_seconds',
      help: 'Latency of fiat provider API calls',
      labelNames: ['provider', 'operation'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
      registers: [this.register],
    });

    this.fiatQuoteComparison = new promClient.Histogram({
      name: 'solpay_fiat_quote_comparison_duration_seconds',
      help: 'Duration of quote comparison across providers',
      labelNames: ['currency', 'type'],
      buckets: [0.5, 1, 2, 5, 10],
      registers: [this.register],
    });

    this.fiatTransactionAmount = new promClient.Histogram({
      name: 'solpay_fiat_transaction_amount',
      help: 'Amount of fiat transactions in USD equivalent',
      labelNames: ['provider', 'type', 'currency'],
      buckets: [10, 50, 100, 500, 1000, 5000, 10000],
      registers: [this.register],
    });

    this.fiatProviderAvailability = new promClient.Gauge({
      name: 'solpay_fiat_provider_availability',
      help: 'Availability status of fiat providers (1 = available, 0 = unavailable)',
      labelNames: ['provider'],
      registers: [this.register],
    });

    // WebSocket Metrics
    this.wsActiveConnections = new promClient.Gauge({
      name: 'solpay_ws_active_connections',
      help: 'Number of active WebSocket connections',
      labelNames: ['client_type'],
      registers: [this.register],
    });

    this.wsConnectionTotal = new promClient.Counter({
      name: 'solpay_ws_connections_total',
      help: 'Total number of WebSocket connections',
      labelNames: ['client_type'],
      registers: [this.register],
    });

    this.wsDisconnectionTotal = new promClient.Counter({
      name: 'solpay_ws_disconnections_total',
      help: 'Total number of WebSocket disconnections',
      labelNames: ['client_type', 'reason'],
      registers: [this.register],
    });

    this.wsMessagesSent = new promClient.Counter({
      name: 'solpay_ws_messages_sent_total',
      help: 'Total number of WebSocket messages sent',
      labelNames: ['event_type', 'room'],
      registers: [this.register],
    });

    this.wsMessagesReceived = new promClient.Counter({
      name: 'solpay_ws_messages_received_total',
      help: 'Total number of WebSocket messages received',
      labelNames: ['event_type'],
      registers: [this.register],
    });

    this.wsMessageDuration = new promClient.Histogram({
      name: 'solpay_ws_message_duration_seconds',
      help: 'Duration of WebSocket message processing',
      labelNames: ['event_type'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
      registers: [this.register],
    });

    this.wsSubscriptions = new promClient.Gauge({
      name: 'solpay_ws_subscriptions',
      help: 'Number of active WebSocket subscriptions',
      labelNames: ['subscription_type'],
      registers: [this.register],
    });

    this.wsRoomSubscriptions = new promClient.Gauge({
      name: 'solpay_ws_room_subscriptions',
      help: 'Number of clients subscribed to each room',
      labelNames: ['room_name'],
      registers: [this.register],
    });

    this.wsAuthFailures = new promClient.Counter({
      name: 'solpay_ws_auth_failures_total',
      help: 'Total number of WebSocket authentication failures',
      labelNames: ['reason'],
      registers: [this.register],
    });

    // Invoice Metrics
    this.invoiceCreated = new promClient.Counter({
      name: 'solpay_invoices_created_total',
      help: 'Total number of invoices created',
      labelNames: ['merchant_id', 'currency'],
      registers: [this.register],
    });

    this.invoicePaid = new promClient.Counter({
      name: 'solpay_invoices_paid_total',
      help: 'Total number of invoices paid',
      labelNames: ['merchant_id', 'currency'],
      registers: [this.register],
    });

    this.invoiceExpired = new promClient.Counter({
      name: 'solpay_invoices_expired_total',
      help: 'Total number of invoices expired',
      labelNames: ['merchant_id'],
      registers: [this.register],
    });

    this.invoiceCancelled = new promClient.Counter({
      name: 'solpay_invoices_cancelled_total',
      help: 'Total number of invoices cancelled',
      labelNames: ['merchant_id'],
      registers: [this.register],
    });

    this.invoicePaymentDuration = new promClient.Histogram({
      name: 'solpay_invoice_payment_duration_seconds',
      help: 'Duration from invoice creation to payment',
      labelNames: ['merchant_id'],
      buckets: [10, 30, 60, 300, 600, 1800, 3600],
      registers: [this.register],
    });

    // Transaction Monitor Metrics
    this.solanaSignatureMonitored = new promClient.Gauge({
      name: 'solpay_solana_signatures_monitored',
      help: 'Number of Solana signatures being monitored',
      registers: [this.register],
    });

    this.solanaAccountMonitored = new promClient.Gauge({
      name: 'solpay_solana_accounts_monitored',
      help: 'Number of Solana accounts being monitored',
      registers: [this.register],
    });

    this.solanaTransactionConfirmed = new promClient.Counter({
      name: 'solpay_solana_transactions_confirmed_total',
      help: 'Total number of confirmed Solana transactions',
      labelNames: ['invoice_id'],
      registers: [this.register],
    });

    this.solanaTransactionFailed = new promClient.Counter({
      name: 'solpay_solana_transactions_failed_total',
      help: 'Total number of failed Solana transactions',
      labelNames: ['error_type'],
      registers: [this.register],
    });

    this.solanaRpcLatency = new promClient.Histogram({
      name: 'solpay_solana_rpc_latency_seconds',
      help: 'Latency of Solana RPC calls',
      labelNames: ['method'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
      registers: [this.register],
    });

    // Wallet Metrics
    this.walletCreated = new promClient.Counter({
      name: 'solpay_wallets_created_total',
      help: 'Total number of wallets created',
      labelNames: ['wallet_type'],
      registers: [this.register],
    });

    this.walletBalanceUpdates = new promClient.Counter({
      name: 'solpay_wallet_balance_updates_total',
      help: 'Total number of wallet balance updates',
      labelNames: ['wallet_id'],
      registers: [this.register],
    });

    this.walletTransactionSent = new promClient.Counter({
      name: 'solpay_wallet_transactions_sent_total',
      help: 'Total number of transactions sent from wallets',
      labelNames: ['wallet_id', 'currency'],
      registers: [this.register],
    });

    this.walletTransactionReceived = new promClient.Counter({
      name: 'solpay_wallet_transactions_received_total',
      help: 'Total number of transactions received by wallets',
      labelNames: ['wallet_id', 'currency'],
      registers: [this.register],
    });

    // System Metrics
    this.databaseQueryDuration = new promClient.Histogram({
      name: 'solpay_database_query_duration_seconds',
      help: 'Duration of database queries',
      labelNames: ['query_type', 'table'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
      registers: [this.register],
    });

    this.databaseConnectionPoolSize = new promClient.Gauge({
      name: 'solpay_database_connection_pool_size',
      help: 'Size of database connection pool',
      labelNames: ['state'],
      registers: [this.register],
    });

    this.redisOperationDuration = new promClient.Histogram({
      name: 'solpay_redis_operation_duration_seconds',
      help: 'Duration of Redis operations',
      labelNames: ['operation'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
      registers: [this.register],
    });

    this.cacheHitRate = new promClient.Gauge({
      name: 'solpay_cache_hit_rate',
      help: 'Cache hit rate percentage',
      labelNames: ['cache_type'],
      registers: [this.register],
    });
  }

  onModuleInit() {
    // Initialize provider availability to 1 (available)
    this.fiatProviderAvailability.set({ provider: 'stripe' }, 1);
    this.fiatProviderAvailability.set({ provider: 'ramp' }, 1);
    this.fiatProviderAvailability.set({ provider: 'moonpay' }, 1);
  }

  /**
   * Get metrics in Prometheus format
   */
  async getMetrics(): Promise<string> {
    return this.register.metrics();
  }

  /**
   * Get metrics as JSON
   */
  async getMetricsJSON(): Promise<promClient.metric[]> {
    return this.register.getMetricsAsJSON();
  }

  /**
   * Clear all metrics (useful for testing)
   */
  clearMetrics(): void {
    this.register.clear();
  }

  /**
   * Get the registry
   */
  getRegister(): promClient.Registry {
    return this.register;
  }
}
