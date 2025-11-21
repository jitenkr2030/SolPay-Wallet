import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger, UseGuards } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { TransactionMonitorService } from './transaction-monitor.service';
import { PrometheusService } from '../monitoring/metrics/prometheus.service';
import { OnEvent } from '@nestjs/event-emitter';

interface ClientSubscription {
  socketId: string;
  userId?: string;
  walletAddress?: string;
  references: Set<string>;
  walletSubscriptionId?: number;
}

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  },
  namespace: '/transactions',
})
export class WebSocketGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebSocketGateway.name);
  private clients: Map<string, ClientSubscription> = new Map();

  constructor(
    private readonly transactionMonitor: TransactionMonitorService,
    private readonly prometheusService: PrometheusService,
  ) {}

  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    
    this.clients.set(client.id, {
      socketId: client.id,
      references: new Set(),
    });

    // Record WebSocket connection metrics
    this.prometheusService.wsConnectionTotal.labels('default').inc();
    this.prometheusService.wsActiveConnections.labels('default').inc();

    // Send connection confirmation
    client.emit('connected', {
      message: 'Connected to SolPay WebSocket server',
      timestamp: new Date().toISOString(),
    });
  }

  async handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);

    const subscription = this.clients.get(client.id);

    if (subscription) {
      // Unsubscribe from wallet if subscribed
      if (subscription.walletSubscriptionId !== undefined) {
        try {
          await this.transactionMonitor.unsubscribeFromWallet(
            subscription.walletSubscriptionId,
          );
        } catch (error) {
          this.logger.error(`Error unsubscribing wallet: ${error.message}`);
        }
      }

      this.clients.delete(client.id);
      
      // Record WebSocket disconnection metrics
      this.prometheusService.wsDisconnectionTotal.labels('default', 'client_disconnect').inc();
      this.prometheusService.wsActiveConnections.labels('default').dec();
    }
  }

  /**
   * Subscribe to a specific invoice reference
   */
  @SubscribeMessage('subscribe:invoice')
  async handleInvoiceSubscription(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { invoiceId: string; reference: string },
  ) {
    this.logger.log(`Client ${client.id} subscribing to invoice: ${data.invoiceId}`);

    const subscription = this.clients.get(client.id);
    if (!subscription) {
      client.emit('error', { message: 'Client not found' });
      return;
    }

    try {
      // Monitor the reference
      await this.transactionMonitor.monitorReference({
        reference: data.reference,
        onTransaction: (signature) => {
          this.logger.log(`Transaction detected for invoice ${data.invoiceId}: ${signature}`);

          // Emit to this specific client
          client.emit('invoice:payment', {
            invoiceId: data.invoiceId,
            reference: data.reference,
            signature,
            timestamp: new Date().toISOString(),
          });

          // Also broadcast to all clients subscribed to this invoice
          this.server.to(`invoice:${data.invoiceId}`).emit('invoice:payment', {
            invoiceId: data.invoiceId,
            reference: data.reference,
            signature,
            timestamp: new Date().toISOString(),
          });
        },
        onError: (error) => {
          client.emit('error', {
            message: 'Transaction monitoring error',
            error: error.message,
          });
        },
      });

      subscription.references.add(data.reference);
      client.join(`invoice:${data.invoiceId}`);

      client.emit('subscribed', {
        invoiceId: data.invoiceId,
        reference: data.reference,
      });
    } catch (error) {
      this.logger.error(`Subscription error: ${error.message}`);
      client.emit('error', { message: 'Subscription failed', error: error.message });
    }
  }

  /**
   * Unsubscribe from an invoice
   */
  @SubscribeMessage('unsubscribe:invoice')
  handleInvoiceUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { invoiceId: string },
  ) {
    this.logger.log(`Client ${client.id} unsubscribing from invoice: ${data.invoiceId}`);
    client.leave(`invoice:${data.invoiceId}`);

    client.emit('unsubscribed', {
      invoiceId: data.invoiceId,
    });
  }

  /**
   * Subscribe to wallet transactions
   */
  @SubscribeMessage('subscribe:wallet')
  async handleWalletSubscription(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { walletAddress: string },
  ) {
    this.logger.log(`Client ${client.id} subscribing to wallet: ${data.walletAddress}`);

    const subscription = this.clients.get(client.id);
    if (!subscription) {
      client.emit('error', { message: 'Client not found' });
      return;
    }

    try {
      // Unsubscribe from previous wallet if any
      if (subscription.walletSubscriptionId !== undefined) {
        await this.transactionMonitor.unsubscribeFromWallet(
          subscription.walletSubscriptionId,
        );
      }

      // Subscribe to new wallet
      const subscriptionId = this.transactionMonitor.subscribeToWallet(
        data.walletAddress,
        (signature) => {
          this.logger.log(`Wallet transaction detected: ${signature}`);

          client.emit('wallet:transaction', {
            walletAddress: data.walletAddress,
            signature,
            timestamp: new Date().toISOString(),
          });
        },
      );

      subscription.walletAddress = data.walletAddress;
      subscription.walletSubscriptionId = subscriptionId;

      client.join(`wallet:${data.walletAddress}`);

      client.emit('subscribed', {
        walletAddress: data.walletAddress,
        subscriptionId,
      });
    } catch (error) {
      this.logger.error(`Wallet subscription error: ${error.message}`);
      client.emit('error', { message: 'Subscription failed', error: error.message });
    }
  }

  /**
   * Unsubscribe from wallet
   */
  @SubscribeMessage('unsubscribe:wallet')
  async handleWalletUnsubscribe(@ConnectedSocket() client: Socket) {
    this.logger.log(`Client ${client.id} unsubscribing from wallet`);

    const subscription = this.clients.get(client.id);
    if (!subscription) {
      return;
    }

    try {
      if (subscription.walletSubscriptionId !== undefined) {
        await this.transactionMonitor.unsubscribeFromWallet(
          subscription.walletSubscriptionId,
        );
      }

      if (subscription.walletAddress) {
        client.leave(`wallet:${subscription.walletAddress}`);
      }

      subscription.walletAddress = undefined;
      subscription.walletSubscriptionId = undefined;

      client.emit('unsubscribed', {
        message: 'Wallet unsubscribed',
      });
    } catch (error) {
      this.logger.error(`Wallet unsubscribe error: ${error.message}`);
    }
  }

  /**
   * Get transaction status
   */
  @SubscribeMessage('transaction:status')
  async handleTransactionStatus(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { signature: string },
  ) {
    try {
      const status = await this.transactionMonitor.getTransactionStatus(data.signature);

      client.emit('transaction:status:response', {
        signature: data.signature,
        ...status,
      });
    } catch (error) {
      this.logger.error(`Transaction status error: ${error.message}`);
      client.emit('error', { message: 'Failed to get transaction status', error: error.message });
    }
  }

  /**
   * Listen to transaction detected events and broadcast
   */
  @OnEvent('transaction.detected')
  handleTransactionDetected(payload: { reference: string; signature: string; timestamp: Date }) {
    this.logger.log(`Broadcasting transaction detected: ${payload.signature}`);

    // Broadcast to all connected clients
    this.server.emit('transaction:detected', {
      reference: payload.reference,
      signature: payload.signature,
      timestamp: payload.timestamp.toISOString(),
    });
  }

  /**
   * Broadcast invoice paid event
   */
  broadcastInvoicePaid(invoiceId: string, data: any) {
    this.logger.log(`Broadcasting invoice paid: ${invoiceId}`);

    this.server.to(`invoice:${invoiceId}`).emit('invoice:paid', {
      invoiceId,
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Broadcast invoice expired event
   */
  broadcastInvoiceExpired(invoiceId: string) {
    this.logger.log(`Broadcasting invoice expired: ${invoiceId}`);

    this.server.to(`invoice:${invoiceId}`).emit('invoice:expired', {
      invoiceId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Get connection statistics
   */
  @SubscribeMessage('stats')
  handleGetStats(@ConnectedSocket() client: Socket) {
    const healthStatus = this.transactionMonitor.getHealthStatus();

    client.emit('stats:response', {
      connectedClients: this.clients.size,
      solanaConnection: healthStatus.isConnected,
      activeMonitors: healthStatus.activeMonitors,
    });
  }
}
