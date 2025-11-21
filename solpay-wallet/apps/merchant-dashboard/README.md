# SolPay Merchant Dashboard

A modern, production-ready merchant dashboard for SolPay - A Solana-based payment processing platform.

## Features

### 📊 Dashboard Overview
- Real-time business metrics and KPIs
- Revenue charts and analytics
- Transaction history visualization
- Quick action buttons

### 💳 Invoice Management
- Create payment invoices with custom amounts
- Generate Solana Pay QR codes automatically
- Track invoice status (pending, paid, expired, cancelled)
- Download QR codes for offline use
- Real-time payment status updates

### 💰 Transaction Tracking
- Comprehensive transaction history
- Filter and search capabilities
- Direct links to Solana Explorer
- Transaction status monitoring
- Fee tracking and reporting

### 🔑 API Key Management
- Generate API keys for programmatic access
- Set granular permissions (read/write)
- Track key usage and last accessed time
- Secure key revocation

### 🔔 Webhook Configuration
- Configure webhook endpoints for event notifications
- Subscribe to specific events (invoice.paid, transaction.confirmed, etc.)
- Toggle webhooks on/off
- Monitor webhook failures
- Automatic signature generation for security

### ⚙️ Settings
- Update business information
- View account details and KYC status
- Manage wallet addresses
- Access API documentation

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **HTTP Client**: Axios
- **Charts**: Recharts
- **QR Codes**: react-qr-code
- **Notifications**: react-hot-toast
- **UI Components**: Headless UI
- **Date Handling**: date-fns
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Running SolPay backend API

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_SOLANA_NETWORK=devnet
```

3. Start the development server:
```bash
npm run dev
```

The dashboard will be available at `http://localhost:3002`

### Build for Production

```bash
npm run build
npm run start
```

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Dashboard home
│   ├── invoices/          # Invoice management
│   ├── transactions/      # Transaction history
│   ├── api-keys/          # API key management
│   ├── webhooks/          # Webhook configuration
│   ├── settings/          # Account settings
│   ├── layout.tsx         # Root layout with sidebar
│   ├── providers.tsx      # React Query & Toast providers
│   └── globals.css        # Global styles
│
├── components/
│   ├── ui/                # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   └── Utilities.tsx
│   │
│   └── features/          # Feature-specific components
│       ├── CreateInvoiceModal.tsx
│       ├── StatsOverview.tsx
│       ├── RevenueChart.tsx
│       └── InvoicesList.tsx
│
├── lib/                   # Core utilities
│   ├── types.ts          # TypeScript interfaces
│   ├── api.ts            # API client
│   ├── utils.ts          # Helper functions
│   └── store.ts          # Zustand stores
│
└── hooks/                 # Custom React hooks
    └── index.ts          # Data fetching hooks
```

## API Integration

The dashboard integrates with the SolPay backend API. Key endpoints:

- `POST /auth/merchant/login` - Authentication
- `GET /merchants/dashboard/stats` - Dashboard metrics
- `GET /invoices` - List invoices
- `POST /invoices` - Create invoice
- `GET /transactions` - Transaction history
- `POST /merchants/api-keys` - Create API key
- `POST /merchants/webhooks` - Create webhook

### Authentication

The dashboard uses JWT tokens for authentication:

1. User logs in with email/password
2. Backend returns JWT token
3. Token is stored in localStorage
4. All API requests include `Authorization: Bearer <token>` header
5. Automatic redirect to login on 401 responses

## Key Features Implementation

### Real-time Updates

Invoice status updates automatically using React Query's refetch interval:

```typescript
useQuery({
  queryKey: ['invoice', id],
  queryFn: () => apiClient.getInvoice(id),
  refetchInterval: 5000, // Poll every 5 seconds
});
```

### Solana Pay Integration

QR codes are generated using the Solana Pay URL spec:

```typescript
const solanaPayUrl = generateSolanaPayUrl(
  recipientAddress,
  amount,
  label,
  message,
  memo
);
```

### State Management

Zustand provides lightweight state management:

- **Auth Store**: User authentication state
- **UI Store**: Sidebar, theme preferences
- **Modal Store**: Modal visibility states

### Error Handling

Comprehensive error handling with toast notifications:

- API errors display user-friendly messages
- Network errors trigger retry logic
- 401 responses redirect to login
- Form validation with inline error messages

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | `http://localhost:3000/api` |
| `NEXT_PUBLIC_SOLANA_NETWORK` | Solana network | `devnet` |

## Development

### Code Style

- TypeScript strict mode enabled
- ESLint for code linting
- Prettier for code formatting
- Component-based architecture

### Component Guidelines

1. Use TypeScript interfaces for props
2. Implement proper error boundaries
3. Add loading and empty states
4. Make components reusable
5. Follow accessibility best practices

### API Client Pattern

All API calls go through a centralized client:

```typescript
// In api.ts
export const apiClient = new ApiClient();

// In components
import { apiClient } from '@/lib/api';
const response = await apiClient.getInvoices();
```

## Deployment

### Vercel (Recommended)

1. Connect your repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main

### Docker

```bash
docker build -t solpay-merchant-dashboard .
docker run -p 3002:3002 solpay-merchant-dashboard
```

### Traditional Hosting

```bash
npm run build
npm run start
```

Serve the `.next` directory with a Node.js server.

## Security Considerations

- ✅ JWT tokens stored in localStorage
- ✅ Automatic token expiration handling
- ✅ HTTPS required in production
- ✅ API rate limiting on backend
- ✅ Input validation and sanitization
- ✅ XSS protection via React
- ✅ CSRF protection via SameSite cookies

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Performance

- Code splitting with Next.js
- Image optimization
- React Query caching
- Lazy loading for modals
- Optimistic updates

## Contributing

1. Follow the existing code structure
2. Add TypeScript types for all props
3. Include loading and error states
4. Test on multiple browsers
5. Update documentation

## License

MIT License - see LICENSE file for details

## Support

For questions or issues:
- GitHub Issues: [Create an issue](https://github.com/your-repo/issues)
- Email: support@solpay.com
- Documentation: [API Docs](https://docs.solpay.com)

---

Built with ❤️ by the SolPay Team
