# SolPay Mobile App

A production-ready React Native/Expo mobile wallet for Solana with Solana Pay QR code scanning.

## Features

- **Wallet Management**: Create, import, and switch between multiple wallets
- **Balance Display**: Real-time SOL and SPL token balances
- **Send SOL**: Transfer SOL with address validation and fee estimation
- **Receive**: Generate QR codes with optional amount/label/message
- **Scan to Pay**: Scan Solana Pay QR codes for instant payments
- **Transaction History**: View and track all transactions
- **Network Selection**: Switch between Mainnet, Devnet, and Testnet
- **Secure Storage**: Private keys encrypted with device secure store

## Tech Stack

- **Framework**: React Native with Expo SDK 50
- **Language**: TypeScript
- **Navigation**: React Navigation (Stack + Bottom Tabs)
- **State Management**: Zustand
- **Blockchain**: @solana/web3.js
- **QR Codes**: react-native-qrcode-svg, expo-barcode-scanner
- **Storage**: expo-secure-store, @react-native-async-storage

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- iOS: Xcode (for simulator)
- Android: Android Studio (for emulator)

### Installation

```bash
# Install dependencies
npm install

# Start Expo development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android
```

## Project Structure

```
src/
├── components/         # Reusable UI components
│   ├── Button.tsx
│   ├── Input.tsx
│   └── Card.tsx
├── screens/            # Screen components
│   ├── HomeScreen.tsx
│   ├── SendScreen.tsx
│   ├── ReceiveScreen.tsx
│   ├── ScanPayScreen.tsx
│   ├── TransactionsScreen.tsx
│   └── ProfileScreen.tsx
├── store/              # Zustand state management
│   └── index.ts
├── theme/              # Colors, spacing, typography
│   └── index.ts
├── types/              # TypeScript interfaces
│   └── index.ts
└── utils/              # Utility functions
    └── solana.ts       # Solana/Web3 utilities
```

## Key Features

### Wallet Creation
- Generate new Solana keypair using @solana/web3.js
- Private keys stored encrypted in device secure storage
- Support for multiple wallets

### Solana Pay Integration
- Parse `solana:` URLs with amount, label, message, memo
- Generate QR codes for receiving payments
- Scan and process payment requests
- Support for reference keys for transaction tracking

### Transaction Processing
- Send SOL with confirmation dialogs
- Real-time balance updates
- Transaction history with explorer links
- Fee estimation

### Security
- Private keys never leave the device
- Encrypted storage via expo-secure-store
- Confirmation dialogs for all transactions
- Network isolation per wallet

## Screens

### Home Screen
- Total SOL balance with USD estimate
- Token list with balances
- Quick action buttons (Send, Receive, Scan)
- Pull-to-refresh for balance updates

### Send Screen
- Recipient address input with validation
- Amount input with max button
- Transaction summary with fee
- Confirmation before sending

### Receive Screen
- QR code generation with Solana Pay URL
- Optional amount request
- Share and copy address functions

### Scan Screen
- Camera-based QR code scanner
- Solana Pay URL parsing
- Direct wallet address detection
- Instant payment processing

### Transactions Screen
- List of recent transactions
- Status indicators (confirmed/failed)
- One-tap to view on Solana Explorer
- Pull-to-refresh

### Profile/Settings Screen
- Current wallet info
- Wallet switching
- Network selection (Mainnet/Devnet/Testnet)
- Export private key (with warnings)
- App version info

## Building for Production

### Configure EAS Build

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure
```

### Build APK/IPA

```bash
# Build for Android
eas build -p android --profile production

# Build for iOS
eas build -p ios --profile production
```

### Submit to Stores

```bash
# Submit to Google Play
eas submit -p android

# Submit to App Store
eas submit -p ios
```

## Environment Configuration

The app uses the Solana RPC endpoints:
- Mainnet: `https://api.mainnet-beta.solana.com`
- Devnet: `https://api.devnet.solana.com`
- Testnet: `https://api.testnet.solana.com`

For production, configure custom RPC endpoints for better reliability.

## Testing

### Development Testing
1. Create wallet on Devnet
2. Get test SOL from [Solana Faucet](https://faucet.solana.com)
3. Test send/receive between wallets
4. Scan QR codes for Solana Pay

### QR Code Testing
Generate test QR codes at: https://docs.solanapay.com/

## Security Considerations

- Never share private keys
- Always verify recipient addresses
- Use Devnet for testing
- Backup recovery phrases
- Enable device biometrics

## License

MIT
