# SolPay Wallet - Web Frontend

A production-ready Solana wallet interface built with Next.js 14, featuring wallet connection, token swaps via Jupiter, and Solana Pay QR code generation.

## Features

- **Wallet Connection**: Support for Phantom, Solflare, Torus, and Ledger wallets
- **Dashboard**: View SOL balance, token holdings, and transaction history
- **Send & Receive**: Transfer SOL and SPL tokens with QR code generation
- **Jupiter Swaps**: Best rates across all Solana DEXs
- **Solana Pay**: Generate payment request QR codes for merchants
- **Responsive Design**: Mobile-friendly interface
- **Real-time Updates**: Auto-refresh balances and transactions

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Forms**: React Hook Form + Zod
- **Wallet**: Solana Wallet Adapter
- **Notifications**: React Hot Toast

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Start development server
npm run dev
```

### Environment Variables

```env
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Home/Dashboard
│   ├── providers.tsx       # React Query & Toast providers
│   ├── swap/               # Token swap page
│   └── pay/                # Solana Pay QR generator
├── components/
│   ├── features/           # Feature-specific components
│   │   ├── SendModal.tsx
│   │   ├── ReceiveModal.tsx
│   │   ├── SwapPanel.tsx
│   │   └── TransactionList.tsx
│   ├── ui/                 # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Card.tsx
│   │   └── Utilities.tsx
│   └── wallet/             # Wallet adapter components
├── hooks/                  # Custom React hooks
├── lib/                    # Utilities and configuration
│   ├── api.ts              # API client
│   ├── store.ts            # Zustand stores
│   ├── types.ts            # TypeScript types
│   └── utils.ts            # Utility functions
└── styles/
    └── globals.css         # Global styles
```

## Key Components

### SendModal
Send SOL to any Solana address with:
- Address validation
- Amount input with max button
- Transaction fee estimation
- Explorer link on success

### ReceiveModal
Generate QR codes for receiving:
- Basic address QR
- Solana Pay URL with amount/label/message
- Download QR as PNG

### SwapPanel
Jupiter-powered token swaps:
- Popular token selection
- Real-time quotes
- Slippage settings
- Price impact warnings

### TransactionList
Transaction history display:
- Send/receive/swap type detection
- Status badges
- Relative timestamps
- Explorer links

## API Integration

The frontend connects to the backend API for:
- User authentication (wallet signature)
- Wallet management
- Transaction history (stored)
- Invoice creation

Direct blockchain queries are used for:
- SOL/token balances
- Recent transactions
- Swap execution

## Scripts

```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run start     # Start production server
npm run lint      # Run ESLint
npm run type-check # Run TypeScript check
```

## Customization

### Adding New Tokens
Edit the `POPULAR_TOKENS` array in `SwapPanel.tsx`:

```typescript
const POPULAR_TOKENS = [
  { symbol: 'SOL', mint: '...', decimals: 9, logo: '◎' },
  // Add more tokens
];
```

### Styling
Modify `tailwind.config.js` for theme customization:

```javascript
theme: {
  extend: {
    colors: {
      solana: {
        purple: '#9945FF',
        green: '#14F195',
        blue: '#00D1FF',
      },
    },
  },
}
```

## Production Deployment

### Build

```bash
npm run build
```

### Environment Setup

For production, set:
- `NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta`
- `NEXT_PUBLIC_SOLANA_RPC_URL` to a reliable RPC (Helius, QuickNode, etc.)

### Deployment Options

- **Vercel**: Optimal for Next.js
- **AWS Amplify**: Good for AWS ecosystem
- **Docker**: Use provided Dockerfile

## Security Considerations

- Never expose private keys
- All transactions require user signature
- Rate limiting on API calls
- Input validation on all forms

## License

MIT
