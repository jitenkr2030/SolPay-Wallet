import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Share,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useWalletStore } from '../store';
import { Card, Button, Input } from '../components';
import { Colors, Spacing, FontSizes, BorderRadius } from '../theme';
import { generateSolanaPayUrl, shortenAddress } from '../utils/solana';

export default function ReceiveScreen() {
  const { activeWallet } = useWalletStore();
  
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const walletAddress = activeWallet?.publicKey || '';

  // Generate Solana Pay URL
  const solanaPayUrl = generateSolanaPayUrl({
    recipient: walletAddress,
    amount: amount ? parseFloat(amount) : undefined,
    label: label || undefined,
    message: message || undefined,
  });

  const handleCopy = async () => {
    await Clipboard.setStringAsync(walletAddress);
    setCopied(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Send SOL to my wallet:\n\n${walletAddress}${amount ? `\n\nAmount: ${amount} SOL` : ''}`,
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      console.error(error);
    }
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
      <ScrollView style={styles.scrollView}>
        {/* QR Code */}
        <Card style={styles.qrCard}>
          <View style={styles.qrContainer}>
            <QRCode
              value={solanaPayUrl}
              size={200}
              color={Colors.solana.purple}
              backgroundColor="#fff"
            />
          </View>
          <Text style={styles.scanText}>
            Scan to pay with Solana Pay
          </Text>
        </Card>

        {/* Wallet Address */}
        <Card style={styles.addressCard}>
          <Text style={styles.label}>Your Wallet Address</Text>
          <View style={styles.addressContainer}>
            <Text style={styles.address} numberOfLines={2}>
              {walletAddress}
            </Text>
          </View>
          
          <View style={styles.buttonRow}>
            <Button
              title={copied ? 'Copied!' : 'Copy'}
              onPress={handleCopy}
              variant="outline"
              size="md"
              style={styles.button}
            />
            <Button
              title="Share"
              onPress={handleShare}
              size="md"
              style={styles.button}
            />
          </View>
        </Card>

        {/* Request Amount */}
        <Card style={styles.requestCard}>
          <Text style={styles.cardTitle}>Request Payment (Optional)</Text>
          
          <Input
            label="Amount (SOL)"
            placeholder="0.00"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />

          <Input
            label="Label"
            placeholder="e.g., Coffee payment"
            value={label}
            onChangeText={setLabel}
          />

          <Input
            label="Message"
            placeholder="e.g., Thanks for your business!"
            value={message}
            onChangeText={setMessage}
          />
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
  qrCard: {
    margin: Spacing.md,
    alignItems: 'center',
  },
  qrContainer: {
    padding: Spacing.lg,
    backgroundColor: '#fff',
    borderRadius: BorderRadius.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  scanText: {
    marginTop: Spacing.md,
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
  },
  addressCard: {
    margin: Spacing.md,
    marginTop: 0,
  },
  label: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    marginBottom: Spacing.sm,
  },
  addressContainer: {
    backgroundColor: Colors.background,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  address: {
    fontSize: FontSizes.sm,
    fontFamily: 'monospace',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  button: {
    flex: 1,
  },
  requestCard: {
    margin: Spacing.md,
    marginTop: 0,
  },
  cardTitle: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: Spacing.md,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.text.tertiary,
    fontSize: FontSizes.md,
  },
});
