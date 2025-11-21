'use client';

import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, ArrowDownLeft, RefreshCw, ExternalLink } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge, Spinner, EmptyState } from '@/components/ui/Utilities';
import { Button } from '@/components/ui/Button';
import { 
  formatRelativeTime, 
  shortenAddress, 
  getExplorerUrl,
  lamportsToSol 
} from '@/lib/utils';

interface TransactionListProps {
  limit?: number;
  showHeader?: boolean;
}

export function TransactionList({ limit = 10, showHeader = true }: TransactionListProps) {
  const { publicKey } = useWallet();
  const { connection } = useConnection();

  const { data: transactions, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['transactions', publicKey?.toBase58(), limit],
    queryFn: async () => {
      if (!publicKey) return [];

      const signatures = await connection.getSignaturesForAddress(publicKey, { limit });
      
      // Fetch transaction details for each signature
      const txDetails = await Promise.all(
        signatures.map(async (sig) => {
          try {
            const tx = await connection.getParsedTransaction(sig.signature, {
              maxSupportedTransactionVersion: 0,
            });
            
            // Determine transaction type and amount
            let type: 'send' | 'receive' | 'swap' | 'other' = 'other';
            let amount = 0;
            let counterparty = '';

            if (tx?.meta && tx.transaction.message.accountKeys) {
              const preBalances = tx.meta.preBalances;
              const postBalances = tx.meta.postBalances;
              const accountKeys = tx.transaction.message.accountKeys;
              
              const myIndex = accountKeys.findIndex(
                (key) => key.pubkey.toBase58() === publicKey.toBase58()
              );

              if (myIndex !== -1) {
                const balanceChange = postBalances[myIndex] - preBalances[myIndex];
                amount = Math.abs(lamportsToSol(balanceChange));
                
                if (balanceChange > 0) {
                  type = 'receive';
                  // Find sender
                  for (let i = 0; i < preBalances.length; i++) {
                    if (i !== myIndex && preBalances[i] - postBalances[i] > 0) {
                      counterparty = accountKeys[i].pubkey.toBase58();
                      break;
                    }
                  }
                } else if (balanceChange < 0) {
                  type = 'send';
                  // Find recipient
                  for (let i = 0; i < postBalances.length; i++) {
                    if (i !== myIndex && postBalances[i] - preBalances[i] > 0) {
                      counterparty = accountKeys[i].pubkey.toBase58();
                      break;
                    }
                  }
                }
              }
            }

            return {
              signature: sig.signature,
              slot: sig.slot,
              blockTime: sig.blockTime,
              status: sig.err ? 'failed' : 'confirmed',
              type,
              amount,
              counterparty,
              memo: sig.memo,
            };
          } catch (error) {
            return {
              signature: sig.signature,
              slot: sig.slot,
              blockTime: sig.blockTime,
              status: sig.err ? 'failed' : 'confirmed',
              type: 'other' as const,
              amount: 0,
              counterparty: '',
              memo: sig.memo,
            };
          }
        })
      );

      return txDetails;
    },
    enabled: !!publicKey,
    refetchInterval: 30000,
  });

  if (!publicKey) {
    return (
      <Card>
        <EmptyState
          title="Connect Wallet"
          description="Connect your wallet to view transaction history"
        />
      </Card>
    );
  }

  return (
    <Card padding="none">
      {showHeader && (
        <div className="p-6 border-b">
          <CardHeader
            title="Recent Transactions"
            subtitle={`Last ${limit} transactions`}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetch()}
                disabled={isRefetching}
              >
                <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
              </Button>
            }
          />
        </div>
      )}

      <div className="divide-y">
        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : transactions && transactions.length > 0 ? (
          transactions.map((tx) => (
            <div
              key={tx.signature}
              className="p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-full ${
                      tx.type === 'receive'
                        ? 'bg-green-100 text-green-600'
                        : tx.type === 'send'
                        ? 'bg-red-100 text-red-600'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {tx.type === 'receive' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : tx.type === 'send' ? (
                      <ArrowUpRight className="w-4 h-4" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium capitalize">{tx.type}</span>
                      <Badge
                        variant={tx.status === 'confirmed' ? 'success' : 'error'}
                        size="sm"
                      >
                        {tx.status}
                      </Badge>
                    </div>
                    {tx.counterparty && (
                      <p className="text-sm text-gray-500">
                        {tx.type === 'send' ? 'To: ' : 'From: '}
                        {shortenAddress(tx.counterparty)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <p
                    className={`font-semibold ${
                      tx.type === 'receive'
                        ? 'text-green-600'
                        : tx.type === 'send'
                        ? 'text-red-600'
                        : 'text-gray-900'
                    }`}
                  >
                    {tx.type === 'receive' ? '+' : tx.type === 'send' ? '-' : ''}
                    {tx.amount.toFixed(4)} SOL
                  </p>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <span>
                      {tx.blockTime
                        ? formatRelativeTime(new Date(tx.blockTime * 1000))
                        : 'Pending'}
                    </span>
                    <a
                      href={getExplorerUrl(tx.signature, 'tx')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-solana-purple hover:text-solana-purple/80"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            title="No transactions yet"
            description="Your transaction history will appear here"
          />
        )}
      </div>
    </Card>
  );
}
