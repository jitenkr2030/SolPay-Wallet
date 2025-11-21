import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useWalletStore, secureStorage } from '../store';
import { Card, Button } from '../components';
import { Colors, Spacing, FontSizes, BorderRadius } from '../theme';
import { shortenAddress } from '../utils/solana';

export default function ProfileScreen({ navigation }: any) {
  const {
    activeWallet,
    wallets,
    network,
    setNetwork,
    setActiveWallet,
    setWallets,
  } = useWalletStore();

  const [showPrivateKey, setShowPrivateKey] = useState(false);

  const handleNetworkChange = (newNetwork: 'mainnet-beta' | 'devnet' | 'testnet') => {
    setNetwork(newNetwork);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleShowPrivateKey = async () => {
    if (!activeWallet) return;

    Alert.alert(
      'Security Warning',
      'Your private key gives full access to your funds. Never share it with anyone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Show Key',
          style: 'destructive',
          onPress: async () => {
            const privateKey = await secureStorage.getPrivateKey(activeWallet.publicKey);
            if (privateKey) {
              Alert.alert('Private Key', privateKey, [
                { text: 'Copy', onPress: () => {} },
                { text: 'Done' },
              ]);
            }
          },
        },
      ]
    );
  };

  const handleRemoveWallet = () => {
    if (!activeWallet) return;

    Alert.alert(
      'Remove Wallet',
      'Are you sure you want to remove this wallet? Make sure you have backed up your private key.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await secureStorage.deletePrivateKey(activeWallet.publicKey);
            const updatedWallets = wallets.filter(
              (w) => w.publicKey !== activeWallet.publicKey
            );
            setWallets(updatedWallets);
            setActiveWallet(updatedWallets[0] || null);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  const handleSwitchWallet = (publicKey: string) => {
    const wallet = wallets.find((w) => w.publicKey === publicKey);
    if (wallet) {
      setActiveWallet(wallet);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView}>
        {/* Current Wallet */}
        {activeWallet && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Current Wallet</Text>
            <View style={styles.walletInfo}>
              <View style={styles.walletIcon}>
                <Text style={styles.walletIconText}>◎</Text>
              </View>
              <View style={styles.walletDetails}>
                <Text style={styles.walletLabel}>{activeWallet.label}</Text>
                <Text style={styles.walletAddress}>
                  {shortenAddress(activeWallet.publicKey, 8)}
                </Text>
              </View>
            </View>
            
            <View style={styles.buttonRow}>
              <Button
                title="Export Key"
                onPress={handleShowPrivateKey}
                variant="outline"
                size="sm"
                style={styles.flexButton}
              />
              <Button
                title="Remove"
                onPress={handleRemoveWallet}
                variant="ghost"
                size="sm"
                style={styles.flexButton}
              />
            </View>
          </Card>
        )}

        {/* Other Wallets */}
        {wallets.length > 1 && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Switch Wallet</Text>
            {wallets
              .filter((w) => w.publicKey !== activeWallet?.publicKey)
              .map((wallet) => (
                <TouchableOpacity
                  key={wallet.publicKey}
                  style={styles.walletItem}
                  onPress={() => handleSwitchWallet(wallet.publicKey)}
                >
                  <View style={styles.walletItemLeft}>
                    <Text style={styles.walletItemLabel}>{wallet.label}</Text>
                    <Text style={styles.walletItemAddress}>
                      {shortenAddress(wallet.publicKey, 6)}
                    </Text>
                  </View>
                  <Text style={styles.walletItemBalance}>
                    {wallet.balance.toFixed(2)} SOL
                  </Text>
                </TouchableOpacity>
              ))}
          </Card>
        )}

        {/* Network Selection */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Network</Text>
          
          <TouchableOpacity
            style={[styles.networkItem, network === 'mainnet-beta' && styles.networkActive]}
            onPress={() => handleNetworkChange('mainnet-beta')}
          >
            <View>
              <Text style={styles.networkName}>Mainnet</Text>
              <Text style={styles.networkDesc}>Production network</Text>
            </View>
            {network === 'mainnet-beta' && (
              <Text style={styles.checkmark}>✓</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.networkItem, network === 'devnet' && styles.networkActive]}
            onPress={() => handleNetworkChange('devnet')}
          >
            <View>
              <Text style={styles.networkName}>Devnet</Text>
              <Text style={styles.networkDesc}>Development network</Text>
            </View>
            {network === 'devnet' && (
              <Text style={styles.checkmark}>✓</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.networkItem, network === 'testnet' && styles.networkActive]}
            onPress={() => handleNetworkChange('testnet')}
          >
            <View>
              <Text style={styles.networkName}>Testnet</Text>
              <Text style={styles.networkDesc}>Testing network</Text>
            </View>
            {network === 'testnet' && (
              <Text style={styles.checkmark}>✓</Text>
            )}
          </TouchableOpacity>
        </Card>

        {/* App Info */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Build</Text>
            <Text style={styles.infoValue}>Production</Text>
          </View>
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
  section: {
    margin: Spacing.md,
    marginBottom: 0,
  },
  sectionTitle: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: Spacing.md,
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  walletIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.solana.purple + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  walletIconText: {
    fontSize: FontSizes.xl,
    color: Colors.solana.purple,
  },
  walletDetails: {
    flex: 1,
  },
  walletLabel: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  walletAddress: {
    fontSize: FontSizes.sm,
    color: Colors.text.tertiary,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexButton: {
    flex: 1,
  },
  walletItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  walletItemLeft: {
    flex: 1,
  },
  walletItemLabel: {
    fontSize: FontSizes.sm,
    fontWeight: '500',
    color: Colors.text.primary,
  },
  walletItemAddress: {
    fontSize: FontSizes.xs,
    color: Colors.text.tertiary,
    fontFamily: 'monospace',
  },
  walletItemBalance: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  networkItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.background,
  },
  networkActive: {
    backgroundColor: Colors.solana.purple + '15',
    borderWidth: 1,
    borderColor: Colors.solana.purple,
  },
  networkName: {
    fontSize: FontSizes.md,
    fontWeight: '500',
    color: Colors.text.primary,
  },
  networkDesc: {
    fontSize: FontSizes.xs,
    color: Colors.text.tertiary,
    marginTop: 2,
  },
  checkmark: {
    fontSize: FontSizes.lg,
    color: Colors.solana.purple,
    fontWeight: 'bold',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  infoLabel: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
  },
  infoValue: {
    fontSize: FontSizes.sm,
    color: Colors.text.primary,
    fontWeight: '500',
  },
});
