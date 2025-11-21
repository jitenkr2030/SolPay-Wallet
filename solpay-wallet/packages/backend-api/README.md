# SolPay Wallet Backend API

Production-grade NestJS backend API for Solana wallet and payment system.

## 🚀 Features

### Core Functionality
- **Wallet Management**: Create, manage, and sync Solana wallets
- **Solana Pay Integration**: Complete invoice and payment system
- **Token Swaps**: Jupiter aggregator integration for best rates
- **Transaction Tracking**: Real-time transaction monitoring
- **Merchant Accounts**: Business accounts with API keys and webhooks
- **KYC/Verification**: User and merchant verification system

### Security
- ✅ Wallet signature authentication (no passwords needed)
- ✅ JWT token-based authorization
- ✅ Rate limiting
- ✅ Helmet security headers
- ✅ CORS configuration
- ✅ Input validation with class-validator

### Architecture
- ✅ TypeORM with PostgreSQL
- ✅ Comprehensive error handling
- ✅ Logging and monitoring
- ✅ Swagger API documentation
- ✅ Database migrations
- ✅ Unit and E2E testing setup

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- Solana RPC endpoint (Quicknode, Helius, or public)

## 🛠️ Installation

```bash
# Install dependencies
npm install

# Setup environment variables
cp .env.example .env

# Edit .env with your configuration
DATABASE_URL=postgresql://user:password@localhost:5432/solpay
JWT_SECRET=your-secret-key-here
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

## 🗄️ Database Setup

```bash
# Run migrations
npm run migration:run

# Generate new migration (after entity changes)
npm run migration:generate -- MigrationName

# Revert last migration
npm run migration:revert
```

## 🏃 Running the Application

```bash
# Development mode with hot reload
npm run dev

# Production mode
npm run build
npm run start:prod

# Run tests
npm test
npm run test:e2e
npm run test:cov
```

## 📚 API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:3001/api/docs
- **Health Check**: http://localhost:3001/api/health

## 🔐 Authentication Flow

1. **Request Nonce**
   ```
   POST /api/auth/nonce
   { "pubkey": "user_wallet_address" }
   ```

2. **Sign Message** (Client-side with wallet)
   ```typescript
   const message = `Sign this message to authenticate: ${nonce}`;
   const signature = await wallet.signMessage(message);
   ```

3. **Login**
   ```
   POST /api/auth/wallet/login
   {
     "pubkey": "user_wallet_address",
     "signature": "signed_message",
     "message": "original_message_with_nonce"
   }
   ```

4. **Use Access Token**
   ```
   Authorization: Bearer <access_token>
   ```

## 📡 API Endpoints

### Auth
- `POST /api/auth/nonce` - Generate authentication nonce
- `POST /api/auth/wallet/login` - Login with wallet signature
- `POST /api/auth/refresh` - Refresh access token

### Users
- `GET /api/users/me` - Get current user
- `PUT /api/users/me` - Update profile
- `POST /api/users/me/verify-email` - Verify email
- `POST /api/users/me/enable-2fa` - Enable 2FA

### Wallets
- `POST /api/wallets` - Create wallet
- `GET /api/wallets` - Get user's wallets
- `GET /api/wallets/:id/balance` - Get wallet balance
- `POST /api/wallets/:id/sync` - Sync wallet data
- `POST /api/wallets/:id/transfer` - Transfer tokens

### Transactions
- `GET /api/transactions` - Get user transactions
- `GET /api/transactions/stats` - Transaction statistics
- `GET /api/transactions/:id` - Get transaction details

### Invoices (Solana Pay)
- `POST /api/invoices` - Create invoice
- `GET /api/invoices` - Get merchant invoices
- `POST /api/invoices/verify-payment` - Verify payment
- `PUT /api/invoices/:id/cancel` - Cancel invoice

### Merchants
- `POST /api/merchants` - Register as merchant
- `GET /api/merchants/me/dashboard` - Dashboard stats
- `POST /api/merchants/me/webhook` - Configure webhook
- `POST /api/merchants/me/regenerate-api-key` - New API key

### Swaps
- `GET /api/swaps/quote` - Get swap quote
- `POST /api/swaps/transaction` - Get swap transaction
- `GET /api/swaps/tokens` - Get token list
- `GET /api/swaps/tokens/popular` - Popular tokens

## 🧪 Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 🏗️ Project Structure

```
src/
├── modules/
│   ├── auth/           # Authentication & authorization
│   ├── users/          # User management
│   ├── wallets/        # Wallet operations
│   ├── transactions/   # Transaction tracking
│   ├── invoices/       # Solana Pay invoices
│   ├── merchants/      # Merchant accounts
│   ├── swaps/          # Jupiter swap integration
│   └── health/         # Health checks
├── common/
│   └── exceptions.ts   # Custom exceptions
├── config/
│   └── typeorm.config.ts
├── decorators/         # Custom decorators
├── filters/            # Exception filters
├── guards/             # Auth guards
├── interceptors/       # Logging, transform
├── migrations/         # Database migrations
├── app.module.ts
└── main.ts

## 🔧 Environment Variables

```env
# Server
NODE_ENV=development
PORT=3001

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/solpay

# JWT
JWT_SECRET=your-secret-key-min-32-chars
JWT_EXPIRES_IN=15m

# Solana
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet-beta

# Jupiter
JUPITER_API_URL=https://quote-api.jup.ag/v6

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:3002

# Redis (optional)
REDIS_URL=redis://localhost:6379

# Application
APP_URL=http://localhost:3001
```

## 🚀 Deployment

### Docker

```bash
# Build
docker build -t solpay-backend .

# Run
docker run -p 3001:3001 --env-file .env solpay-backend
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use secure JWT_SECRET (32+ random chars)
- [ ] Configure proper CORS_ORIGIN
- [ ] Set up PostgreSQL with SSL
- [ ] Configure Solana RPC endpoint (paid tier recommended)
- [ ] Set up Redis for caching
- [ ] Enable database SSL connection
- [ ] Configure proper logging
- [ ] Set up monitoring (PM2, New Relic, etc.)
- [ ] Run migrations on production database
- [ ] Set up automated backups

## 📊 Database Schema

### Users
- Wallet-based authentication
- KYC status and data
- 2FA support
- Role-based permissions

### Wallets
- Multi-wallet support per user
- SOL and SPL token balances
- NFT tracking
- Transaction history

### Transactions
- Full transaction tracking
- Swap information
- Payment references
- Status monitoring

### Invoices
- Solana Pay URLs
- Webhook notifications
- Expiration handling
- Refund support

### Merchants
- Business verification
- API key management
- Webhook configuration
- Analytics tracking

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📝 License

MIT

## 💬 Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/yourrepo/issues)
- Documentation: http://localhost:3001/api/docs

---

Built with ❤️ using NestJS and Solana
