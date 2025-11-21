# SolPay Wallet

A comprehensive Solana-based wallet application with Solana Pay integration for merchants and consumers.

## Features

### Consumer Wallet
- Create/import non-custodial wallet (seed phrase, Ledger support)
- View SOL + SPL token balances
- Send/receive tokens with automatic ATA creation
- Built-in swap via Jupiter aggregator
- Solana Pay: scan QR codes to pay merchants
- Transaction history & receipts

### Merchant Features
- Generate Solana Pay QR codes / invoices
- Real-time payment webhooks
- Dashboard with transactions, settlements, refunds
- Merchant KYC onboarding

### Admin Platform
- User support panel
- Rate & fee configuration
- Token listing / blacklisting
- Analytics & fraud monitoring

## Project Structure

```
solpay-wallet/
├── apps/
│   ├── web-frontend/         # Next.js consumer wallet
│   ├── mobile/               # React Native mobile app
│   └── merchant-dashboard/   # Merchant admin panel
├── packages/
│   ├── backend-api/          # NestJS API server
│   ├── shared-lib/           # Shared TypeScript types & utils
│   ├── anchor-programs/      # Solana programs (optional)
│   └── infra/                # Terraform infrastructure
├── scripts/                  # Helper scripts
├── docker/                   # Docker configurations
└── README.md
```

## Quick Start

### Prerequisites

- Node.js >= 18
- npm >= 9
- Docker & Docker Compose (for databases)

### Setup

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd solpay-wallet
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start database services:**
   ```bash
   npm run docker:up
   ```

4. **Build shared library:**
   ```bash
   npm run build:shared
   ```

5. **Start development servers:**
   ```bash
   # Terminal 1: Backend API
   npm run dev:api

   # Terminal 2: Web Frontend
   npm run dev:web

   # Terminal 3: Merchant Dashboard
   npm run dev:merchant
   ```

### Ports

| Service | Port | URL |
|---------|------|-----|
| Web Frontend | 3000 | http://localhost:3000 |
| Backend API | 3001 | http://localhost:3001 |
| Merchant Dashboard | 3002 | http://localhost:3002 |
| PostgreSQL | 5432 | - |
| Redis | 6379 | - |

## Development

### Available Scripts

```bash
# Development
npm run dev:web          # Start web frontend
npm run dev:api          # Start backend API
npm run dev:merchant     # Start merchant dashboard
npm run dev:mobile       # Start mobile app (Expo)

# Building
npm run build:all        # Build all packages
npm run build:shared     # Build shared library
npm run build:api        # Build backend API

# Docker
npm run docker:up        # Start Docker services
npm run docker:down      # Stop Docker services
npm run docker:build     # Build Docker images

# Testing
npm run test:all         # Run all tests
npm run lint:all         # Lint all packages
```

### Backend API Endpoints

```
POST   /api/v1/auth/wallet/login     - Wallet authentication
GET    /api/v1/wallets/balances      - Get wallet balances
GET    /api/v1/wallets/history       - Transaction history

POST   /api/v1/invoices              - Create invoice
GET    /api/v1/invoices/:id          - Get invoice
POST   /api/v1/invoices/webhook      - Payment webhook

GET    /api/v1/swaps/quote           - Get swap quote
POST   /api/v1/swaps/execute         - Execute swap

POST   /api/v1/merchants/register    - Register merchant
GET    /api/v1/merchants/dashboard   - Merchant stats
```

## Architecture

### Technology Stack

- **Frontend**: React, Next.js 14, TailwindCSS
- **Mobile**: React Native, Expo
- **Backend**: NestJS, TypeORM, PostgreSQL
- **Blockchain**: Solana, @solana/web3.js, Jupiter SDK
- **Caching**: Redis
- **Infrastructure**: Docker, Terraform (AWS)

### Solana Pay Flow

1. Merchant creates invoice → generates unique reference keypair
2. QR code contains Solana Pay URL with reference
3. Consumer scans QR → wallet shows payment details
4. Consumer approves → transaction includes reference
5. Backend monitors for transactions with reference
6. On detection → marks invoice paid → triggers webhook

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `SOLANA_NETWORK` | Solana network (devnet/mainnet-beta) | devnet |
| `SOLANA_RPC_URL` | Solana RPC endpoint | https://api.devnet.solana.com |
| `DATABASE_URL` | PostgreSQL connection string | - |
| `REDIS_URL` | Redis connection string | - |
| `JWT_SECRET` | JWT signing secret | - |
| `JUPITER_API_URL` | Jupiter API endpoint | https://quote-api.jup.ag/v6 |

## Deployment

### Docker

```bash
# Build all images
npm run docker:build

# Start production stack
docker-compose -f docker/docker-compose.yml up -d
```

### AWS (Terraform)

```bash
cd packages/infra/terraform
terraform init
terraform plan
terraform apply
```

## Security Considerations

- **Non-custodial**: Private keys never leave the client
- **Signature verification**: Wallet ownership verified via signature
- **JWT authentication**: Stateless auth with configurable expiration
- **Rate limiting**: Protect API endpoints from abuse
- **Transaction simulation**: Estimate fees and detect errors before broadcast

## Testing

### Devnet Testing

1. Generate test wallet:
   ```bash
   bash scripts/generate-keypair.sh
   ```

2. Get devnet SOL:
   ```bash
   solana airdrop 2 <YOUR_ADDRESS> --url devnet
   ```

3. Test Solana Pay flow with devnet tokens

## Roadmap

### Phase A - MVP
- [x] Wallet core (create/import/send/receive)
- [x] Solana Pay QR/invoice + merchant webhook
- [x] Swap via Jupiter
- [x] Basic merchant dashboard

### Phase B - Growth
- [ ] Fiat on/off ramps
- [ ] KYC integration
- [ ] Analytics & reporting
- [ ] Mobile apps (iOS/Android)

### Phase C - Scale
- [ ] Custodial vault
- [ ] Recurring payments
- [ ] Loyalty & token incentives
- [ ] Regulatory compliance

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Support

For questions or issues, please open a GitHub issue or contact the team.

---

Built with ❤️ for the Solana ecosystem
