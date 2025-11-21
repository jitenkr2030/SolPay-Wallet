import { test, expect } from '@playwright/test';

test.describe('Web Frontend - Home Page', () => {
  test('should display home page', async ({ page }) => {
    await page.goto('/');

    // Check for main elements
    await expect(page).toHaveTitle(/SolPay/i);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('should have working navigation', async ({ page }) => {
    await page.goto('/');

    // Test navigation links
    const navLinks = page.locator('nav a');
    const linkCount = await navLinks.count();
    expect(linkCount).toBeGreaterThan(0);

    // Click on first nav link
    if (linkCount > 0) {
      await navLinks.first().click();
      await expect(page).not.toHaveURL('/');
    }
  });

  test('should be responsive', async ({ page }) => {
    await page.goto('/');

    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('body')).toBeVisible();

    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('body')).toBeVisible();

    // Test desktop viewport
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('body')).toBeVisible();
  });

  test('should have working CTA buttons', async ({ page }) => {
    await page.goto('/');

    // Look for CTA buttons
    const ctaButtons = page.locator('a[href*="app"], button:has-text("Get Started"), button:has-text("Connect")');
    
    if (await ctaButtons.count() > 0) {
      await ctaButtons.first().click();
      // Should navigate or open modal
      await page.waitForLoadState('networkidle');
    }
  });
});

test.describe('Web Frontend - Authentication', () => {
  test('should display login form', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /login|sign in/i })).toBeVisible();
  });

  test('should validate login form', async ({ page }) => {
    await page.goto('/login');

    // Submit empty form
    await page.getByRole('button', { name: /login|sign in/i }).click();

    // Should show validation errors
    await expect(page.getByText(/required|invalid/i)).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel(/email/i).fill('invalid@example.com');
    await page.getByLabel(/password/i).fill('wrongpassword');
    await page.getByRole('button', { name: /login|sign in/i }).click();

    // Wait for error message
    await expect(page.getByText(/invalid|incorrect|failed/i)).toBeVisible({ timeout: 5000 });
  });

  test('should display register form', async ({ page }) => {
    await page.goto('/register');

    await expect(page.getByLabel(/name/i)).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /register|sign up|create/i })).toBeVisible();
  });

  test('should have link between login and register', async ({ page }) => {
    await page.goto('/login');

    // Should have link to register
    const registerLink = page.getByRole('link', { name: /register|sign up|create account/i });
    await expect(registerLink).toBeVisible();
    await registerLink.click();
    await expect(page).toHaveURL(/register/);

    // Should have link back to login
    const loginLink = page.getByRole('link', { name: /login|sign in/i });
    await expect(loginLink).toBeVisible();
  });
});

test.describe('Web Frontend - Wallet Connection', () => {
  test('should display connect wallet button', async ({ page }) => {
    await page.goto('/');

    const connectButton = page.getByRole('button', { name: /connect.*wallet/i });
    await expect(connectButton).toBeVisible();
  });

  test('should show wallet options when clicked', async ({ page }) => {
    await page.goto('/');

    const connectButton = page.getByRole('button', { name: /connect.*wallet/i });
    await connectButton.click();

    // Should show wallet selection modal or dropdown
    await expect(page.getByText(/phantom|solflare|wallet/i)).toBeVisible({ timeout: 3000 });
  });
});

test.describe('Web Frontend - Send Transaction', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to send page (may require auth)
    await page.goto('/send');
  });

  test('should display send form', async ({ page }) => {
    await expect(page.getByLabel(/recipient|to|address/i)).toBeVisible();
    await expect(page.getByLabel(/amount/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /send|transfer/i })).toBeVisible();
  });

  test('should validate recipient address', async ({ page }) => {
    const addressInput = page.getByLabel(/recipient|to|address/i);
    await addressInput.fill('invalid-address');
    await addressInput.blur();

    await expect(page.getByText(/invalid.*address/i)).toBeVisible();
  });

  test('should validate amount', async ({ page }) => {
    const amountInput = page.getByLabel(/amount/i);
    
    // Test negative amount
    await amountInput.fill('-1');
    await amountInput.blur();
    await expect(page.getByText(/invalid|positive/i)).toBeVisible();

    // Test zero amount
    await amountInput.fill('0');
    await amountInput.blur();
    await expect(page.getByText(/invalid|greater/i)).toBeVisible();
  });

  test('should show transaction preview', async ({ page }) => {
    const addressInput = page.getByLabel(/recipient|to|address/i);
    const amountInput = page.getByLabel(/amount/i);

    await addressInput.fill('So11111111111111111111111111111111111111112');
    await amountInput.fill('0.01');

    // Look for preview or confirmation
    await expect(page.getByText(/fee|total|preview/i)).toBeVisible();
  });
});
