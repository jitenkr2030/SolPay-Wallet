import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { useWalletStore } from '../store';
import { Card } from '../components';
import { Colors, Spacing, FontSizes, BorderRadius } from '../theme';
import {
  getConnection,
  getRecentTransactions,
  shortenAddress,
  getExplorerUrl,
} from '../utils/solana';
import { Transaction } from '../types';

export default function TransactionsScreen() {
  const { activeWallet, network, transactions, setTransactions, isRefreshing, setRefreshing } = useWalletStore();

  const fetchTransactions = useCallback(async () => {
    if (!activeWallet) return;

    try {
      const connection = getConnection(network);
      const txs = await getRecentTransactions(connection, activeWallet.publicKey, 50);
      
      // Map to our transaction format
      const formattedTxs: Transaction[] = txs.map((tx) => ({
        signature: tx.signature,
        type: 'other',
        status: tx.status as 'confirmed' | 'pending' | 'failed',
        amount: 0,
        from: '',
        to: '',
        timestamp: tx.timestamp,
        memo: tx.memo || undefined,
      }));

      setTransactions(formattedTxs);
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
    }
  }, [activeWallet, network]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTransactions();
    setRefreshing(false);
  };

  const handleTransactionPress = (signature: string) => {
    Linking.openURL(getExplorerUrl(signature, network));
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const isReceive = item.type === 'receive';
    const isSend = item.type === 'send';

    return (
      <TouchableOpacity
        style={styles.txItem}
        onPress={() => handleTransactionPress(item.signature)}
      >
        <View style={styles.txLeft}>
          <View style={[
            styles.txIcon,
            { backgroundColor: item.status === 'confirmed' ? Colors.success + '20' : Colors.error + '20' }
          ]}>
            <Text style={styles.txIconText}>
              {item.status === 'confirmed' ? '✓' : '✗'}
            </Text>
          </View>
          <View>
            <Text style={styles.txSignature}>
              {shortenAddress(item.signature, 8)}
            </Text>
            <Text style={styles.txTime}>
              {new Date(item.timestamp).toLocaleString()}
            </Text>
          </View>
        </View>
        <View style={styles.txRight}>
          <Text style={[
            styles.txStatus,
            { color: item.status === 'confirmed' ? Colors.success : Colors.error }
          ]}>
            {item.status}
          </Text>
          <Text style={styles.txExplorer}>View →</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (!activeWallet) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No wallet connected</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.signature}
        renderItem={renderTransaction}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={Colors.solana.purple}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No Transactions</Text>
            <Text style={styles.emptySubtitle}>
              Your transaction history will appear here
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: Spacing.md,
    flexGrow: 1,
  },
  txItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  txIconText: {
    fontSize: FontSizes.lg,
  },
  txSignature: {
    fontSize: FontSizes.sm,
    fontFamily: 'monospace',
    color: Colors.text.primary,
    fontWeight: '500',
  },
  txTime: {
    fontSize: FontSizes.xs,
    color: Colors.text.tertiary,
    marginTop: 2,
  },
  txRight: {
    alignItems: 'flex-end',
  },
  txStatus: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  txExplorer: {
    fontSize: FontSizes.xs,
    color: Colors.solana.purple,
    marginTop: 2,
  },
  separator: {
    height: Spacing.sm,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: FontSizes.sm,
    color: Colors.text.tertiary,
    textAlign: 'center',
  },
  emptyText: {
    color: Colors.text.tertiary,
    fontSize: FontSizes.md,
  },
});
