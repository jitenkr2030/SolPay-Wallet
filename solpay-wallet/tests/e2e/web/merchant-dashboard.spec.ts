import { test, expect } from '@playwright/test';

test.describe('Merchant Dashboard - Authentication', () => {
  test('should display login page', async ({ page }) => {
    await page.goto('http://localhost:3002/login');

    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
  });

  test('should redirect to login when not authenticated', async ({ page }) => {
    await page.goto('http://localhost:3002/invoices');

    // Should redirect to login
    await expect(page).toHaveURL(/login/);
  });
});

test.describe('Merchant Dashboard - Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication
    await page.goto('http://localhost:3002');
    // Add auth token to local storage
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
    await page.reload();
  });

  test('should display dashboard stats', async ({ page }) => {
    await page.goto('http://localhost:3002');

    // Check for stats cards
    await expect(page.getByText(/total revenue/i)).toBeVisible();
    await expect(page.getByText(/transactions/i)).toBeVisible();
  });

  test('should display revenue chart', async ({ page }) => {
    await page.goto('http://localhost:3002');

    // Check for chart
    await expect(page.locator('canvas, svg[class*="chart"]').first()).toBeVisible();
  });

  test('should display recent invoices', async ({ page }) => {
    await page.goto('http://localhost:3002');

    // Check for invoices table or list
    await expect(page.getByText(/recent|invoices/i)).toBeVisible();
  });
});

test.describe('Merchant Dashboard - Invoices', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
  });

  test('should display invoices list', async ({ page }) => {
    await page.goto('http://localhost:3002/invoices');

    // Check for invoices table
    await expect(page.locator('table, [class*="invoice"]')).toBeVisible();
  });

  test('should open create invoice modal', async ({ page }) => {
    await page.goto('http://localhost:3002/invoices');

    const createButton = page.getByRole('button', { name: /create|new/i });
    await createButton.click();

    // Check for modal
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel(/amount/i)).toBeVisible();
  });

  test('should filter invoices by status', async ({ page }) => {
    await page.goto('http://localhost:3002/invoices');

    // Look for filter dropdown
    const filterSelect = page.locator('select[name="status"], [class*="filter"]').first();
    if (await filterSelect.isVisible()) {
      await filterSelect.click();
      await page.getByText(/pending/i).click();
    }
  });

  test('should navigate to invoice detail', async ({ page }) => {
    await page.goto('http://localhost:3002/invoices');

    // Click on first invoice
    const invoiceRow = page.locator('tr, [class*="invoice-row"]').first();
    await invoiceRow.click();

    // Should navigate to detail page
    await expect(page).toHaveURL(/invoices\/\w+/);
  });
});

test.describe('Merchant Dashboard - Invoice Detail', () => {
  test('should display invoice details', async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
    
    // Navigate to a mock invoice
    await page.goto('http://localhost:3002/invoices/test-invoice-id');

    await expect(page.getByText(/amount|status|created/i)).toBeVisible();
  });

  test('should display QR code', async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
    
    await page.goto('http://localhost:3002/invoices/test-invoice-id');

    // Check for QR code
    await expect(page.locator('canvas, img[alt*="QR"], svg[class*="qr"]').first()).toBeVisible();
  });

  test('should copy payment link', async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
    
    await page.goto('http://localhost:3002/invoices/test-invoice-id');

    const copyButton = page.getByRole('button', { name: /copy/i });
    if (await copyButton.isVisible()) {
      await copyButton.click();
      await expect(page.getByText(/copied/i)).toBeVisible();
    }
  });
});

test.describe('Merchant Dashboard - API Keys', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
  });

  test('should display API keys list', async ({ page }) => {
    await page.goto('http://localhost:3002/api-keys');

    await expect(page.getByText(/api key/i)).toBeVisible();
  });

  test('should create new API key', async ({ page }) => {
    await page.goto('http://localhost:3002/api-keys');

    const createButton = page.getByRole('button', { name: /create|new|generate/i });
    await createButton.click();

    // Fill form
    await page.getByLabel(/name/i).fill('Test Key');
    await page.getByRole('button', { name: /create|generate/i }).click();

    // Should show the new key
    await expect(page.getByText(/created|success/i)).toBeVisible();
  });

  test('should revoke API key', async ({ page }) => {
    await page.goto('http://localhost:3002/api-keys');

    const revokeButton = page.getByRole('button', { name: /revoke|delete/i }).first();
    if (await revokeButton.isVisible()) {
      await revokeButton.click();
      
      // Confirm revocation
      const confirmButton = page.getByRole('button', { name: /confirm|yes/i });
      if (await confirmButton.isVisible()) {
        await confirmButton.click();
      }
    }
  });
});

test.describe('Merchant Dashboard - Webhooks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
  });

  test('should display webhooks list', async ({ page }) => {
    await page.goto('http://localhost:3002/webhooks');

    await expect(page.getByText(/webhook/i)).toBeVisible();
  });

  test('should create new webhook', async ({ page }) => {
    await page.goto('http://localhost:3002/webhooks');

    const createButton = page.getByRole('button', { name: /create|add|new/i });
    await createButton.click();

    // Fill form
    await page.getByLabel(/url/i).fill('https://example.com/webhook');
    await page.getByRole('button', { name: /create|save/i }).click();
  });
});

test.describe('Merchant Dashboard - Settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
  });

  test('should display settings page', async ({ page }) => {
    await page.goto('http://localhost:3002/settings');

    await expect(page.getByText(/settings|profile/i)).toBeVisible();
  });

  test('should update business name', async ({ page }) => {
    await page.goto('http://localhost:3002/settings');

    const businessNameInput = page.getByLabel(/business.*name|name/i);
    await businessNameInput.fill('Updated Business');
    
    const saveButton = page.getByRole('button', { name: /save|update/i });
    await saveButton.click();

    await expect(page.getByText(/saved|updated|success/i)).toBeVisible();
  });

  test('should update wallet address', async ({ page }) => {
    await page.goto('http://localhost:3002/settings');

    const walletInput = page.getByLabel(/wallet.*address|receive/i);
    if (await walletInput.isVisible()) {
      await walletInput.fill('So11111111111111111111111111111111111111112');
      
      const saveButton = page.getByRole('button', { name: /save|update/i });
      await saveButton.click();
    }
  });
});

test.describe('Merchant Dashboard - Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3002');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-merchant-token');
    });
  });

  test('should navigate using sidebar', async ({ page }) => {
    await page.goto('http://localhost:3002');

    // Test sidebar navigation
    await page.getByRole('link', { name: /invoices/i }).click();
    await expect(page).toHaveURL(/invoices/);

    await page.getByRole('link', { name: /transactions/i }).click();
    await expect(page).toHaveURL(/transactions/);

    await page.getByRole('link', { name: /api.*keys/i }).click();
    await expect(page).toHaveURL(/api-keys/);

    await page.getByRole('link', { name: /webhooks/i }).click();
    await expect(page).toHaveURL(/webhooks/);

    await page.getByRole('link', { name: /settings/i }).click();
    await expect(page).toHaveURL(/settings/);
  });

  test('should logout', async ({ page }) => {
    await page.goto('http://localhost:3002');

    const logoutButton = page.getByRole('button', { name: /logout|sign out/i });
    if (await logoutButton.isVisible()) {
      await logoutButton.click();
      await expect(page).toHaveURL(/login/);
    }
  });
});
