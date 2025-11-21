import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useWalletStore } from '../store';
import { Card, Button } from '../components';
import { Colors, Spacing, FontSizes, BorderRadius } from '../theme';
import {
  getConnection,
  getBalance,
  getTokenAccounts,
  generateWallet,
  shortenAddress,
  formatSol,
} from '../utils/solana';
import { secureStorage } from '../store';

export default function HomeScreen({ navigation }: any) {
  const {
    activeWallet,
    wallets,
    tokens,
    network,
    isRefreshing,
    setActiveWallet,
    setWallets,
    setTokens,
    setRefreshing,
    updateBalance,
  } = useWalletStore();

  const [copied, setCopied] = useState(false);

  // Fetch balance and tokens
  const fetchWalletData = useCallback(async () => {
    if (!activeWallet) return;

    try {
      const connection = getConnection(network);
      
      // Get SOL balance
      const balance = await getBalance(connection, activeWallet.publicKey);
      updateBalance(activeWallet.publicKey, balance);

      // Get token accounts
      const tokenAccounts = await getTokenAccounts(connection, activeWallet.publicKey);
      setTokens(tokenAccounts);
    } catch (error) {
      console.error('Failed to fetch wallet data:', error);
    }
  }, [activeWallet, network]);

  // Refresh handler
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchWalletData();
    setRefreshing(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  // Initial fetch
  useEffect(() => {
    if (activeWallet) {
      fetchWalletData();
    }
  }, [activeWallet, fetchWalletData]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchWalletData, 30000);
    return () => clearInterval(interval);
  }, [fetchWalletData]);

  // Create new wallet
  const handleCreateWallet = async () => {
    try {
      const { publicKey, privateKey } = generateWallet();
      
      const newWallet = {
        publicKey,
        label: `Wallet ${wallets.length + 1}`,
        balance: 0,
        isDefault: wallets.length === 0,
      };

      // Save private key securely
      await secureStorage.savePrivateKey(publicKey, privateKey);

      // Update store
      const updatedWallets = [...wallets, newWallet];
      setWallets(updatedWallets);
      setActiveWallet(newWallet);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Wallet Created',
        'Your new wallet has been created. Make sure to backup your recovery phrase!',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Failed to create wallet:', error);
      Alert.alert('Error', 'Failed to create wallet');
    }
  };

  // Copy address
  const handleCopyAddress = async () => {
    if (!activeWallet) return;
    await Clipboard.setStringAsync(activeWallet.publicKey);
    setCopied(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => setCopied(false), 2000);
  };

  // No wallet state
  if (!activeWallet) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Welcome to SolPay</Text>
          <Text style={styles.emptySubtitle}>
            Create a wallet to get started with Solana payments
          </Text>
          <Button
            title="Create Wallet"
            onPress={handleCreateWallet}
            size="lg"
            style={styles.createButton}
          />
          <Button
            title="Import Wallet"
            onPress={() => navigation.navigate('ImportWallet')}
            variant="outline"
            size="lg"
          />
        </View>
      </SafeAreaView>
    );
  }

  const usdValue = activeWallet.balance * 100; // Mock USD price

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={Colors.solana.purple}
          />
        }
      >
        {/* Balance Card */}
        <Card style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Total Balance</Text>
          <Text style={styles.balanceValue}>
            {formatSol(activeWallet.balance)} SOL
          </Text>
          <Text style={styles.balanceUsd}>
            ≈ ${usdValue.toFixed(2)} USD
          </Text>

          {/* Wallet Address */}
          <TouchableOpacity
            style={styles.addressContainer}
            onPress={handleCopyAddress}
          >
            <Text style={styles.address}>
              {shortenAddress(activeWallet.publicKey, 8)}
            </Text>
            <Text style={styles.copyIcon}>{copied ? '✓' : '📋'}</Text>
          </TouchableOpacity>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.sendButton]}
            onPress={() => navigation.navigate('Send')}
          >
            <Text style={styles.actionIcon}>↑</Text>
            <Text style={styles.actionText}>Send</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.receiveButton]}
            onPress={() => navigation.navigate('Receive')}
          >
            <Text style={styles.actionIcon}>↓</Text>
            <Text style={styles.actionTextDark}>Receive</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.scanButton]}
            onPress={() => navigation.navigate('Scan')}
          >
            <Text style={styles.actionIcon}>📷</Text>
            <Text style={styles.actionText}>Scan</Text>
          </TouchableOpacity>
        </View>

        {/* Token List */}
        <Card style={styles.tokenList}>
          <Text style={styles.sectionTitle}>Your Tokens</Text>

          {/* SOL */}
          <View style={styles.tokenItem}>
            <View style={styles.tokenInfo}>
              <View style={styles.tokenIcon}>
                <Text>◎</Text>
              </View>
              <View>
                <Text style={styles.tokenName}>Solana</Text>
                <Text style={styles.tokenSymbol}>SOL</Text>
              </View>
            </View>
            <View style={styles.tokenBalanceContainer}>
              <Text style={styles.tokenBalance}>
                {formatSol(activeWallet.balance)}
              </Text>
              <Text style={styles.tokenUsd}>
                ${usdValue.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Other tokens */}
          {tokens.map((token) => (
            <View key={token.mint} style={styles.tokenItem}>
              <View style={styles.tokenInfo}>
                <View style={styles.tokenIcon}>
                  <Text>🪙</Text>
                </View>
                <View>
                  <Text style={styles.tokenName}>
                    {token.name || shortenAddress(token.mint)}
                  </Text>
                  <Text style={styles.tokenSymbol}>
                    {token.symbol || 'TOKEN'}
                  </Text>
                </View>
              </View>
              <Text style={styles.tokenBalance}>{token.balance.toFixed(4)}</Text>
            </View>
          ))}

          {tokens.length === 0 && (
            <Text style={styles.noTokens}>
              No other tokens found
            </Text>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  balanceCard: {
    margin: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.solana.purple,
    alignItems: 'center',
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: FontSizes.sm,
  },
  balanceValue: {
    color: '#fff',
    fontSize: FontSizes.xxxl,
    fontWeight: 'bold',
    marginTop: Spacing.sm,
  },
  balanceUsd: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: FontSizes.md,
    marginTop: Spacing.xs,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.md,
  },
  address: {
    color: '#fff',
    fontSize: FontSizes.sm,
    fontFamily: 'monospace',
  },
  copyIcon: {
    marginLeft: Spacing.sm,
    fontSize: FontSizes.sm,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    minWidth: 100,
  },
  sendButton: {
    backgroundColor: Colors.solana.purple,
  },
  receiveButton: {
    backgroundColor: Colors.solana.green,
  },
  scanButton: {
    backgroundColor: Colors.solana.blue,
  },
  actionIcon: {
    fontSize: 20,
    marginBottom: Spacing.xs,
  },
  actionText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: FontSizes.sm,
  },
  actionTextDark: {
    color: '#000',
    fontWeight: '600',
    fontSize: FontSizes.sm,
  },
  tokenList: {
    margin: Spacing.md,
    marginTop: 0,
  },
  sectionTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    marginBottom: Spacing.md,
    color: Colors.text.primary,
  },
  tokenItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  tokenInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tokenIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  tokenName: {
    fontSize: FontSizes.md,
    fontWeight: '500',
    color: Colors.text.primary,
  },
  tokenSymbol: {
    fontSize: FontSizes.sm,
    color: Colors.text.tertiary,
  },
  tokenBalanceContainer: {
    alignItems: 'flex-end',
  },
  tokenBalance: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  tokenUsd: {
    fontSize: FontSizes.sm,
    color: Colors.text.tertiary,
  },
  noTokens: {
    textAlign: 'center',
    color: Colors.text.tertiary,
    paddingVertical: Spacing.lg,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: Spacing.md,
  },
  emptySubtitle: {
    fontSize: FontSizes.md,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  createButton: {
    marginBottom: Spacing.md,
    width: '100%',
  },
});
