# End-to-End Tests

Comprehensive E2E testing suite for SolPay Wallet using Playwright.

## Overview

This test suite covers:
- **API Tests**: Backend API endpoints
- **Web Tests**: Web frontend flows
- **Mobile Tests**: Mobile-responsive behavior
- **Merchant Tests**: Merchant dashboard functionality

## Setup

### Prerequisites

- Node.js 18+
- Running backend API (port 3000)
- Running web frontend (port 3001)
- Running merchant dashboard (port 3002)

### Installation

```bash
# From project root
cd tests/e2e
npm install

# Install browsers
npx playwright install
```

### Configuration

```bash
# Create environment file
cp .env.example .env

# Update with your configuration
```

## Running Tests

### All Tests
```bash
npm test
```

### By Category
```bash
# API tests only
npm run test:api

# Web tests only
npm run test:web

# Mobile tests only
npm run test:mobile
```

### By Browser
```bash
# Run in specific browser
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit

# Mobile browsers
npx playwright test --project=mobile-chrome
npx playwright test --project=mobile-safari
```

### Debug Mode
```bash
# With Playwright Inspector
npm run test:debug

# With UI
npm run test:ui

# Headed mode (see browser)
npm run test:headed
```

## Test Structure

```
tests/e2e/
├── api/                 # API endpoint tests
│   ├── auth.spec.ts
│   ├── invoices.spec.ts
│   ├── transactions.spec.ts
│   ├── merchant.spec.ts
│   └── wallet.spec.ts
├── web/                 # Web UI tests
│   ├── homepage.spec.ts
│   └── merchant-dashboard.spec.ts
├── mobile/              # Mobile-specific tests
│   └── responsive.spec.ts
├── fixtures/            # Test fixtures
│   └── test-fixtures.ts
├── utils/               # Helper utilities
│   └── helpers.ts
├── package.json
└── README.md
```

## Writing Tests

### API Tests

```typescript
import { test, expect } from '../fixtures/test-fixtures';

test('should create invoice', async ({ apiContext, testMerchant }) => {
  const response = await apiContext.post('/api/invoices', {
    data: { amount: 10, memo: 'Test' },
    headers: { Authorization: `Bearer ${testMerchant.token}` },
  });

  expect(response.ok()).toBeTruthy();
  const invoice = await response.json();
  expect(invoice.id).toBeDefined();
});
```

### Web Tests

```typescript
import { test, expect } from '@playwright/test';

test('should display login form', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
});
```

### Mobile Tests

```typescript
test('should have mobile menu', async ({ page }) => {
  await page.goto('/');

  const menuButton = page.locator('[class*="hamburger"]');
  await expect(menuButton).toBeVisible();
});
```

## Fixtures

### Available Fixtures

- **apiContext**: Pre-configured API request context
- **testUser**: Random user data
- **authenticatedUser**: Registered and logged in user
- **testMerchant**: Registered merchant with token
- **testWallet**: Generated Solana keypair

### Using Fixtures

```typescript
test('my test', async ({ apiContext, authenticatedUser, testWallet }) => {
  // Fixtures are automatically set up
});
```

## CI/CD Integration

### GitHub Actions

```yaml
- name: Run E2E Tests
  run: |
    cd tests/e2e
    npm ci
    npx playwright install --with-deps
    npm run test:ci
```

### Artifacts

Tests automatically capture:
- Screenshots on failure
- Videos on failure
- Trace files for debugging

## Reports

### View Report

```bash
# Generate and open report
npm run report
```

### Report Formats

- **HTML**: Visual report with screenshots
- **JSON**: Machine-readable results
- **GitHub**: GitHub Actions annotations

## Best Practices

1. **Use fixtures** for common setup
2. **Test isolation**: Each test should be independent
3. **Use data-testid** attributes for reliable selectors
4. **Mock external services** when appropriate
5. **Keep tests fast**: Aim for <30s per test

## Troubleshooting

### Common Issues

**Tests fail to connect to API**
```bash
# Ensure services are running
npm run dev  # From project root
```

**Browser installation fails**
```bash
# Install with dependencies
npx playwright install --with-deps
```

**Tests timeout**
```bash
# Increase timeout
npx playwright test --timeout=60000
```

### Debug Tips

1. Use `await page.pause()` to stop execution
2. Use `--headed` to see browser
3. Check `test-results/` for screenshots
4. Use Playwright Inspector for step-through

## Coverage

| Category | Tests | Coverage |
|----------|-------|----------|
| Auth API | 8 | ✅ |
| Invoices API | 9 | ✅ |
| Transactions API | 9 | ✅ |
| Merchant API | 10 | ✅ |
| Wallet API | 9 | ✅ |
| Web Frontend | 15 | ✅ |
| Merchant Dashboard | 20 | ✅ |
| Mobile | 12 | ✅ |

**Total: 92 tests**

## Contributing

1. Follow existing test patterns
2. Add fixtures for new features
3. Update this README for new test categories
4. Ensure tests pass before PR

## License

MIT
