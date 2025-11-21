import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { BarCodeScanner } from 'expo-barcode-scanner';
import * as Haptics from 'expo-haptics';
import { useWalletStore, secureStorage } from '../store';
import { Button } from '../components';
import { Colors, Spacing, FontSizes, BorderRadius } from '../theme';
import {
  parseSolanaPayUrl,
  getConnection,
  sendSol,
  isValidSolanaAddress,
  shortenAddress,
  formatSol,
} from '../utils/solana';

export default function ScanPayScreen({ navigation }: any) {
  const { activeWallet, network, updateBalance } = useWalletStore();
  
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const getPermissions = async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    };
    getPermissions();
  }, []);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || isProcessing) return;
    setScanned(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Try to parse as Solana Pay URL
    const payRequest = parseSolanaPayUrl(data);

    if (payRequest) {
      // Valid Solana Pay URL
      const { recipient, amount, label, message } = payRequest;
      
      let alertMessage = `Recipient: ${shortenAddress(recipient, 6)}`;
      if (amount) alertMessage += `\nAmount: ${amount} SOL`;
      if (label) alertMessage += `\nLabel: ${label}`;
      if (message) alertMessage += `\nMessage: ${message}`;

      Alert.alert(
        'Solana Pay Request',
        alertMessage,
        [
          {
            text: 'Cancel',
            onPress: () => setScanned(false),
            style: 'cancel',
          },
          {
            text: amount ? 'Pay Now' : 'Enter Amount',
            onPress: () => {
              if (amount) {
                handlePayment(recipient, amount);
              } else {
                // Navigate to send screen with recipient pre-filled
                navigation.navigate('Send', { recipient });
              }
            },
          },
        ]
      );
    } else if (isValidSolanaAddress(data)) {
      // Plain Solana address
      Alert.alert(
        'Wallet Address Detected',
        `Would you like to send to ${shortenAddress(data, 6)}?`,
        [
          {
            text: 'Cancel',
            onPress: () => setScanned(false),
            style: 'cancel',
          },
          {
            text: 'Send',
            onPress: () => navigation.navigate('Send', { recipient: data }),
          },
        ]
      );
    } else {
      // Invalid QR
      Alert.alert(
        'Invalid QR Code',
        'This QR code is not a valid Solana Pay request or wallet address.',
        [{ text: 'OK', onPress: () => setScanned(false) }]
      );
    }
  };

  const handlePayment = async (recipient: string, amount: number) => {
    if (!activeWallet) {
      Alert.alert('Error', 'No wallet connected');
      setScanned(false);
      return;
    }

    if (amount > activeWallet.balance) {
      Alert.alert('Insufficient Balance', `You need ${amount} SOL but only have ${formatSol(activeWallet.balance)} SOL`);
      setScanned(false);
      return;
    }

    setIsProcessing(true);
    try {
      const privateKey = await secureStorage.getPrivateKey(activeWallet.publicKey);
      if (!privateKey) throw new Error('Private key not found');

      const connection = getConnection(network);
      await sendSol(connection, privateKey, recipient, amount);

      updateBalance(activeWallet.publicKey, activeWallet.balance - amount - 0.000005);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      Alert.alert(
        'Payment Successful!',
        `Sent ${amount} SOL to ${shortenAddress(recipient, 6)}`,
        [{ text: 'Done', onPress: () => navigation.goBack() }]
      );
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Payment Failed', error.message || 'Transaction failed');
      setScanned(false);
    } finally {
      setIsProcessing(false);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>Camera access denied</Text>
        <Text style={styles.subText}>
          Please enable camera access in your device settings
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <BarCodeScanner
        onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
        style={StyleSheet.absoluteFillObject}
      />
      
      {/* Overlay */}
      <View style={styles.overlay}>
        <View style={styles.overlayTop} />
        <View style={styles.overlayMiddle}>
          <View style={styles.overlaySide} />
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <View style={styles.overlaySide} />
        </View>
        <View style={styles.overlayBottom}>
          <Text style={styles.instruction}>
            Point your camera at a Solana Pay QR code
          </Text>
          {scanned && !isProcessing && (
            <TouchableOpacity
              style={styles.rescanButton}
              onPress={() => setScanned(false)}
            >
              <Text style={styles.rescanText}>Tap to Scan Again</Text>
            </TouchableOpacity>
          )}
          {isProcessing && (
            <Text style={styles.processingText}>Processing payment...</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  statusText: {
    color: '#fff',
    fontSize: FontSizes.lg,
    textAlign: 'center',
  },
  subText: {
    color: Colors.text.tertiary,
    fontSize: FontSizes.sm,
    textAlign: 'center',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayTop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  overlayMiddle: {
    flexDirection: 'row',
  },
  overlaySide: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  scanArea: {
    width: 280,
    height: 280,
    backgroundColor: 'transparent',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: Colors.solana.green,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 12,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 12,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 12,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 12,
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    paddingTop: Spacing.xl,
  },
  instruction: {
    color: '#fff',
    fontSize: FontSizes.md,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  rescanButton: {
    marginTop: Spacing.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.solana.purple,
    borderRadius: BorderRadius.full,
  },
  rescanText: {
    color: '#fff',
    fontSize: FontSizes.sm,
    fontWeight: '600',
  },
  processingText: {
    marginTop: Spacing.lg,
    color: Colors.solana.green,
    fontSize: FontSizes.sm,
  },
});
