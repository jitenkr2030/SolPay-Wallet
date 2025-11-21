# SolPay Admin Panel

Super admin dashboard for managing the SolPay Wallet platform.

## Features

- **Dashboard** - Real-time platform metrics and KPIs
- **User Management** - View, suspend, activate users, KYC verification
- **Merchant Management** - Approve/reject merchant applications
- **Transaction Monitoring** - View all platform transactions
- **Analytics** - Revenue trends, user growth, transaction volume
- **System Settings** - Configure platform limits and security settings

## Tech Stack

- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- React Query
- Chart.js
- Zustand

## Getting Started

### Prerequisites

- Node.js 18+
- Backend API running on port 3000

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local

# Start development server
npm run dev
```

The admin panel will be available at `http://localhost:3003`.

### Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
```

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Dashboard
│   ├── users/             # User management
│   ├── merchants/         # Merchant management
│   ├── transactions/      # Transaction monitoring
│   ├── analytics/         # Analytics dashboard
│   └── settings/          # System settings
├── components/            # React components
│   ├── ui/               # Base UI components
│   └── features/         # Feature components
├── lib/                   # Core library
│   ├── api.ts            # API client
│   ├── types.ts          # TypeScript types
│   └── store.ts          # Zustand stores
└── hooks/                 # Custom React hooks
```

## Available Scripts

```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run start     # Start production server
npm run lint      # Run ESLint
```

## API Integration

The admin panel communicates with the backend API for all data operations:

- **Authentication**: Admin-specific login endpoint
- **Users**: CRUD operations, KYC verification, status management
- **Merchants**: Application review, approval workflow
- **Transactions**: Monitoring, flagging, export
- **Analytics**: Platform statistics, revenue reports
- **Settings**: System configuration management

## Security

- Admin-only authentication
- JWT token-based sessions
- Role-based access control
- Audit logging for all admin actions
- Rate limiting protection

## Pages Overview

### Dashboard (`/`)
- Platform statistics overview
- Revenue chart
- Pending actions
- Recent activity feed

### Users (`/users`)
- User list with filters
- KYC verification workflow
- Suspend/activate users
- Role management

### Merchants (`/merchants`)
- Merchant applications
- Approve/reject workflow
- Business verification
- Revenue tracking

### Transactions (`/transactions`)
- All platform transactions
- Filter by status/date
- Export functionality
- Transaction flagging

### Analytics (`/analytics`)
- Revenue trends
- Transaction volume
- User distribution
- Key metrics

### Settings (`/settings`)
- Transaction limits
- Fee configuration
- Security settings
- Maintenance mode

## Development

### Adding New Features

1. Create page in `src/app/`
2. Add API endpoints in `src/lib/api.ts`
3. Create hooks in `src/hooks/index.ts`
4. Update navigation in `src/app/layout.tsx`

### Styling

Uses Tailwind CSS with custom design tokens:

```css
/* Custom classes in globals.css */
.stat-card { /* Statistics card */ }
.data-table { /* Data table styling */ }
.badge { /* Status badges */ }
.sidebar-link { /* Navigation links */ }
```

## License

MIT
