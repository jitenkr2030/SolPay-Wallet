# WebSocket Transaction Monitoring - Client Integration Guide

## Overview

The SolPay Wallet backend now supports real-time transaction monitoring via WebSocket connections. This replaces the inefficient polling mechanism with event-driven architecture.

## Connection Details

- **Namespace:** `/transactions`
- **Server URL:** `http://localhost:3001` (development) or your production API URL
- **Transport:** WebSocket (Socket.io)

## Client-Side Integration

### 1. Install Socket.io Client

```bash
npm install socket.io-client
```

### 2. React/Next.js Hook Example

```typescript
// hooks/useTransactionMonitor.ts
import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

export interface TransactionEvent {
  signature: string;
  reference: string;
  timestamp: string;
}

export function useTransactionMonitor() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socketInstance = io('http://localhost:3001/transactions', {
      transports: ['websocket'],
      autoConnect: true,
    });

    socketInstance.on('connected', (data) => {
      console.log('Connected to WebSocket:', data);
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from WebSocket');
      setIsConnected(false);
    });

    socketInstance.on('error', (error) => {
      console.error('WebSocket error:', error);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const subscribeToInvoice = useCallback(
    (invoiceId: string, reference: string, onPayment: (event: TransactionEvent) => void) => {
      if (!socket) return;

      // Subscribe to invoice
      socket.emit('subscribe:invoice', { invoiceId, reference });

      // Listen for payment events
      socket.on('invoice:payment', onPayment);

      // Handle subscription confirmation
      socket.on('subscribed', (data) => {
        console.log('Subscribed to invoice:', data);
      });
    },
    [socket]
  );

  const unsubscribeFromInvoice = useCallback(
    (invoiceId: string) => {
      if (!socket) return;

      socket.emit('unsubscribe:invoice', { invoiceId });
      socket.off('invoice:payment');
    },
    [socket]
  );

  const subscribeToWallet = useCallback(
    (walletAddress: string, onTransaction: (event: TransactionEvent) => void) => {
      if (!socket) return;

      // Subscribe to wallet
      socket.emit('subscribe:wallet', { walletAddress });

      // Listen for transaction events
      socket.on('wallet:transaction', onTransaction);
    },
    [socket]
  );

  const unsubscribeFromWallet = useCallback(() => {
    if (!socket) return;

    socket.emit('unsubscribe:wallet');
    socket.off('wallet:transaction');
  }, [socket]);

  const getTransactionStatus = useCallback(
    (signature: string, onStatus: (status: any) => void) => {
      if (!socket) return;

      socket.emit('transaction:status', { signature });
      socket.once('transaction:status:response', onStatus);
    },
    [socket]
  );

  return {
    isConnected,
    subscribeToInvoice,
    unsubscribeFromInvoice,
    subscribeToWallet,
    unsubscribeFromWallet,
    getTransactionStatus,
  };
}
```

### 3. Invoice Payment Monitoring Component

```typescript
// components/InvoicePaymentMonitor.tsx
import React, { useEffect, useState } from 'react';
import { useTransactionMonitor } from '../hooks/useTransactionMonitor';

interface InvoicePaymentMonitorProps {
  invoiceId: string;
  reference: string;
  onPaymentDetected: (signature: string) => void;
}

export function InvoicePaymentMonitor({ 
  invoiceId, 
  reference, 
  onPaymentDetected 
}: InvoicePaymentMonitorProps) {
  const [status, setStatus] = useState<'waiting' | 'detected' | 'confirmed'>('waiting');
  const { isConnected, subscribeToInvoice, unsubscribeFromInvoice } = useTransactionMonitor();

  useEffect(() => {
    if (!isConnected) return;

    subscribeToInvoice(invoiceId, reference, (event) => {
      console.log('Payment detected:', event);
      setStatus('detected');
      onPaymentDetected(event.signature);
    });

    return () => {
      unsubscribeFromInvoice(invoiceId);
    };
  }, [isConnected, invoiceId, reference]);

  return (
    <div className="payment-monitor">
      {!isConnected && <div>Connecting to payment monitor...</div>}
      
      {isConnected && status === 'waiting' && (
        <div>
          <div className="spinner" />
          <p>Waiting for payment...</p>
        </div>
      )}

      {status === 'detected' && (
        <div className="success">
          <p>✓ Payment detected! Confirming...</p>
        </div>
      )}
    </div>
  );
}
```

### 4. Wallet Transaction Monitor

```typescript
// components/WalletTransactionMonitor.tsx
import React, { useEffect, useState } from 'react';
import { useTransactionMonitor } from '../hooks/useTransactionMonitor';

interface WalletTransactionMonitorProps {
  walletAddress: string;
  onTransaction: (signature: string) => void;
}

export function WalletTransactionMonitor({ 
  walletAddress, 
  onTransaction 
}: WalletTransactionMonitorProps) {
  const [recentTxs, setRecentTxs] = useState<string[]>([]);
  const { isConnected, subscribeToWallet, unsubscribeFromWallet } = useTransactionMonitor();

  useEffect(() => {
    if (!isConnected || !walletAddress) return;

    subscribeToWallet(walletAddress, (event) => {
      console.log('New transaction:', event);
      setRecentTxs(prev => [event.signature, ...prev].slice(0, 10));
      onTransaction(event.signature);
    });

    return () => {
      unsubscribeFromWallet();
    };
  }, [isConnected, walletAddress]);

  return (
    <div className="wallet-monitor">
      <h3>Real-time Transactions</h3>
      {isConnected ? (
        <div className="status online">● Connected</div>
      ) : (
        <div className="status offline">○ Disconnected</div>
      )}

      <div className="transactions-list">
        {recentTxs.map((sig, i) => (
          <div key={i} className="tx-item">
            <span>{sig.slice(0, 8)}...{sig.slice(-8)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 5. React Native (Mobile) Example

```typescript
// utils/transactionMonitor.ts
import { io, Socket } from 'socket.io-client';

class TransactionMonitor {
  private socket: Socket | null = null;
  private listeners: Map<string, (data: any) => void> = new Map();

  connect(apiUrl: string) {
    this.socket = io(`${apiUrl}/transactions`, {
      transports: ['websocket'],
      autoConnect: true,
    });

    this.socket.on('connected', (data) => {
      console.log('WebSocket connected:', data);
    });

    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  subscribeToInvoice(
    invoiceId: string,
    reference: string,
    callback: (data: any) => void
  ) {
    if (!this.socket) return;

    this.socket.emit('subscribe:invoice', { invoiceId, reference });
    
    const listener = (data: any) => {
      if (data.invoiceId === invoiceId) {
        callback(data);
      }
    };

    this.socket.on('invoice:payment', listener);
    this.listeners.set(invoiceId, listener);
  }

  unsubscribeFromInvoice(invoiceId: string) {
    if (!this.socket) return;

    this.socket.emit('unsubscribe:invoice', { invoiceId });
    
    const listener = this.listeners.get(invoiceId);
    if (listener) {
      this.socket.off('invoice:payment', listener);
      this.listeners.delete(invoiceId);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }
}

export const transactionMonitor = new TransactionMonitor();
```

## Events Reference

### Client → Server Events

| Event | Payload | Description |
|-------|---------|-------------|
| `subscribe:invoice` | `{ invoiceId, reference }` | Subscribe to invoice payment events |
| `unsubscribe:invoice` | `{ invoiceId }` | Unsubscribe from invoice |
| `subscribe:wallet` | `{ walletAddress }` | Subscribe to wallet transactions |
| `unsubscribe:wallet` | - | Unsubscribe from wallet |
| `transaction:status` | `{ signature }` | Get transaction confirmation status |
| `stats` | - | Get connection statistics |

### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `connected` | `{ message, timestamp }` | Connection established |
| `subscribed` | `{ invoiceId \| walletAddress }` | Subscription confirmed |
| `unsubscribed` | `{ invoiceId \| message }` | Unsubscription confirmed |
| `invoice:payment` | `{ invoiceId, reference, signature, timestamp }` | Payment detected for invoice |
| `invoice:paid` | `{ invoiceId, signature, amount, timestamp }` | Invoice marked as paid |
| `invoice:expired` | `{ invoiceId, timestamp }` | Invoice expired |
| `wallet:transaction` | `{ walletAddress, signature, timestamp }` | New transaction for wallet |
| `transaction:detected` | `{ reference, signature, timestamp }` | Transaction detected (broadcast) |
| `transaction:status:response` | `{ signature, confirmed, finalized, slot }` | Transaction status response |
| `error` | `{ message, error }` | Error occurred |
| `stats:response` | `{ connectedClients, solanaConnection, activeMonitors }` | Statistics response |

## Environment Variables

Add to your frontend `.env`:

```bash
NEXT_PUBLIC_WS_URL=http://localhost:3001
# or
REACT_APP_WS_URL=http://localhost:3001
```

## Testing

### Test with Postman or Socket.io client

```javascript
const socket = io('http://localhost:3001/transactions');

socket.on('connected', (data) => {
  console.log('Connected:', data);
});

// Subscribe to an invoice
socket.emit('subscribe:invoice', {
  invoiceId: 'inv_123',
  reference: '8x9s...4fgh'
});

// Listen for payment
socket.on('invoice:payment', (data) => {
  console.log('Payment received:', data);
});
```

## Benefits vs Polling

| Feature | Polling (Old) | WebSocket (New) |
|---------|---------------|-----------------|
| **Latency** | 5-10 seconds | <1 second |
| **Server Load** | High (continuous requests) | Low (event-driven) |
| **Network Usage** | High (repeated requests) | Low (single connection) |
| **Scalability** | Poor | Excellent |
| **Real-time** | No | Yes |
| **Battery (Mobile)** | High drain | Low drain |

## Production Considerations

1. **Load Balancing:** Use sticky sessions for WebSocket connections
2. **Security:** Implement JWT authentication for sensitive operations
3. **Rate Limiting:** Limit subscriptions per client
4. **Monitoring:** Track active connections and subscription counts
5. **Fallback:** Implement polling fallback if WebSocket fails

## Troubleshooting

### Connection Issues

```typescript
socket.on('connect_error', (error) => {
  console.error('Connection error:', error);
  // Implement exponential backoff retry
});

socket.on('reconnect_attempt', (attemptNumber) => {
  console.log('Reconnecting:', attemptNumber);
});
```

### CORS Issues

Ensure backend CORS is configured:
```env
CORS_ORIGIN=http://localhost:3000,http://localhost:3002
```

---

**Last Updated:** 2025-11-20  
**Status:** ✅ Production Ready
