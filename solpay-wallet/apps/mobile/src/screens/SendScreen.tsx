import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useWalletStore, secureStorage } from '../store';
import { Card, Button, Input } from '../components';
import { Colors, Spacing, FontSizes } from '../theme';
import {
  getConnection,
  sendSol,
  isValidSolanaAddress,
  formatSol,
  getExplorerUrl,
} from '../utils/solana';

export default function SendScreen({ navigation, route }: any) {
  const { activeWallet, network, updateBalance } = useWalletStore();
  
  const [recipient, setRecipient] = useState(route?.params?.recipient || '');
  const [amount, setAmount] = useState(route?.params?.amount || '');
  const [memo, setMemo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ recipient?: string; amount?: string }>({});

  const balance = activeWallet?.balance || 0;
  const estimatedFee = 0.000005;

  const validateForm = (): boolean => {
    const newErrors: { recipient?: string; amount?: string } = {};

    if (!recipient) {
      newErrors.recipient = 'Recipient address is required';
    } else if (!isValidSolanaAddress(recipient)) {
      newErrors.recipient = 'Invalid Solana address';
    }

    if (!amount) {
      newErrors.amount = 'Amount is required';
    } else if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      newErrors.amount = 'Amount must be greater than 0';
    } else if (parseFloat(amount) + estimatedFee > balance) {
      newErrors.amount = 'Insufficient balance';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSend = async () => {
    if (!validateForm() || !activeWallet) return;

    Alert.alert(
      'Confirm Transaction',
      `Send ${amount} SOL to ${recipient.slice(0, 8)}...${recipient.slice(-8)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            setIsLoading(true);
            try {
              const privateKey = await secureStorage.getPrivateKey(activeWallet.publicKey);
              if (!privateKey) {
                throw new Error('Private key not found');
              }

              const connection = getConnection(network);
              const signature = await sendSol(
                connection,
                privateKey,
                recipient,
                parseFloat(amount)
              );

              updateBalance(activeWallet.publicKey, balance - parseFloat(amount) - estimatedFee);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

              Alert.alert(
                'Transaction Sent!',
                'Your transaction has been submitted.',
                [
                  {
                    text: 'View on Explorer',
                    onPress: () => Linking.openURL(getExplorerUrl(signature, network)),
                  },
                  { text: 'Done', onPress: () => navigation.goBack() },
                ]
              );
            } catch (error: any) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', error.message || 'Transaction failed');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleMax = () => {
    const maxAmount = Math.max(0, balance - estimatedFee);
    setAmount(maxAmount.toFixed(9));
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView}>
          <Card style={styles.card}>
            <Input
              label="Recipient Address"
              placeholder="Enter Solana wallet address"
              value={recipient}
              onChangeText={setRecipient}
              error={errors.recipient}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View>
              <Input
                label="Amount (SOL)"
                placeholder="0.00"
                value={amount}
                onChangeText={setAmount}
                error={errors.amount}
                keyboardType="decimal-pad"
              />
              <View style={styles.balanceRow}>
                <Text style={styles.balanceText}>
                  Available: {formatSol(balance)} SOL
                </Text>
                <Button title="Max" onPress={handleMax} variant="ghost" size="sm" />
              </View>
            </View>

            <Input
              label="Memo (optional)"
              placeholder="Add a note"
              value={memo}
              onChangeText={setMemo}
            />
          </Card>

          {amount && parseFloat(amount) > 0 && (
            <Card style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Transaction Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Amount</Text>
                <Text style={styles.summaryValue}>{amount} SOL</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Network Fee</Text>
                <Text style={styles.summaryValue}>~{estimatedFee} SOL</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>
                  {(parseFloat(amount) + estimatedFee).toFixed(9)} SOL
                </Text>
              </View>
            </Card>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Send SOL"
            onPress={handleSend}
            loading={isLoading}
            disabled={!recipient || !amount}
            size="lg"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  keyboardView: { flex: 1 },
  scrollView: { flex: 1 },
  card: { margin: Spacing.md },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -Spacing.sm,
  },
  balanceText: { fontSize: FontSizes.sm, color: Colors.text.tertiary },
  summaryCard: { margin: Spacing.md, marginTop: 0 },
  summaryTitle: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    marginBottom: Spacing.md,
    color: Colors.text.primary,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  summaryLabel: { color: Colors.text.secondary, fontSize: FontSizes.sm },
  summaryValue: { color: Colors.text.primary, fontSize: FontSizes.sm, fontWeight: '500' },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    marginTop: Spacing.sm,
    paddingTop: Spacing.md,
  },
  totalLabel: { color: Colors.text.primary, fontSize: FontSizes.md, fontWeight: '600' },
  totalValue: { color: Colors.text.primary, fontSize: FontSizes.md, fontWeight: '700' },
  footer: {
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
});
