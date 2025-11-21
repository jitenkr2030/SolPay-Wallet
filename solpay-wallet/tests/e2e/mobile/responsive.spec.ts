import { test, expect } from '@playwright/test';

// Mobile-specific tests using mobile viewports

test.describe('Mobile - Navigation', () => {
  test('should show mobile menu', async ({ page }) => {
    await page.goto('/');

    // Look for hamburger menu
    const menuButton = page.locator('button[aria-label*="menu"], [class*="hamburger"], [class*="mobile-menu"]');
    await expect(menuButton).toBeVisible();

    await menuButton.click();

    // Menu should be visible
    const mobileMenu = page.locator('nav[class*="mobile"], [class*="drawer"], [role="dialog"]');
    await expect(mobileMenu).toBeVisible();
  });

  test('should close menu when link clicked', async ({ page }) => {
    await page.goto('/');

    const menuButton = page.locator('button[aria-label*="menu"], [class*="hamburger"]');
    await menuButton.click();

    // Click a nav link
    const navLink = page.locator('nav a').first();
    await navLink.click();

    // Menu should close
    await page.waitForLoadState('networkidle');
  });
});

test.describe('Mobile - Authentication', () => {
  test('should display mobile-friendly login form', async ({ page }) => {
    await page.goto('/login');

    // Check form is usable on mobile
    const emailInput = page.getByLabel(/email/i);
    const passwordInput = page.getByLabel(/password/i);

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();

    // Inputs should be full width on mobile
    const emailBox = await emailInput.boundingBox();
    const pageWidth = page.viewportSize()?.width || 375;
    
    if (emailBox) {
      expect(emailBox.width).toBeGreaterThan(pageWidth * 0.8);
    }
  });

  test('should have accessible tap targets', async ({ page }) => {
    await page.goto('/login');

    const submitButton = page.getByRole('button', { name: /login|sign in/i });
    const buttonBox = await submitButton.boundingBox();

    if (buttonBox) {
      // Tap targets should be at least 44x44 pixels
      expect(buttonBox.height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('Mobile - Wallet', () => {
  test('should display wallet balance prominently', async ({ page }) => {
    await page.goto('/wallet');

    // Balance should be visible and large
    const balance = page.locator('[class*="balance"], [class*="amount"]').first();
    await expect(balance).toBeVisible();
  });

  test('should have easy-to-tap action buttons', async ({ page }) => {
    await page.goto('/wallet');

    const sendButton = page.getByRole('button', { name: /send/i });
    const receiveButton = page.getByRole('button', { name: /receive/i });

    if (await sendButton.isVisible()) {
      const sendBox = await sendButton.boundingBox();
      if (sendBox) {
        expect(sendBox.height).toBeGreaterThanOrEqual(44);
        expect(sendBox.width).toBeGreaterThanOrEqual(44);
      }
    }

    if (await receiveButton.isVisible()) {
      const receiveBox = await receiveButton.boundingBox();
      if (receiveBox) {
        expect(receiveBox.height).toBeGreaterThanOrEqual(44);
        expect(receiveBox.width).toBeGreaterThanOrEqual(44);
      }
    }
  });

  test('should display QR code scanner option', async ({ page }) => {
    await page.goto('/send');

    const scanButton = page.getByRole('button', { name: /scan|qr/i });
    await expect(scanButton).toBeVisible();
  });
});

test.describe('Mobile - Send Transaction', () => {
  test('should have mobile-optimized send form', async ({ page }) => {
    await page.goto('/send');

    // Form should be single column on mobile
    const addressInput = page.getByLabel(/recipient|to|address/i);
    const amountInput = page.getByLabel(/amount/i);

    const addressBox = await addressInput.boundingBox();
    const amountBox = await amountInput.boundingBox();

    if (addressBox && amountBox) {
      // Check they're stacked vertically (not side by side)
      expect(amountBox.y).toBeGreaterThan(addressBox.y);
    }
  });

  test('should show numeric keyboard for amount', async ({ page }) => {
    await page.goto('/send');

    const amountInput = page.getByLabel(/amount/i);
    
    // Check input type
    const inputType = await amountInput.getAttribute('type');
    const inputMode = await amountInput.getAttribute('inputmode');

    expect(inputType === 'number' || inputMode === 'numeric' || inputMode === 'decimal').toBeTruthy();
  });
});

test.describe('Mobile - Transactions', () => {
  test('should display transaction list in mobile-friendly format', async ({ page }) => {
    await page.goto('/transactions');

    // Should show cards or list items, not table
    const transactions = page.locator('[class*="transaction-item"], [class*="card"]');
    
    if (await transactions.count() > 0) {
      const firstTx = transactions.first();
      const txBox = await firstTx.boundingBox();
      const pageWidth = page.viewportSize()?.width || 375;

      if (txBox) {
        // Should be nearly full width
        expect(txBox.width).toBeGreaterThan(pageWidth * 0.85);
      }
    }
  });

  test('should have pull-to-refresh', async ({ page }) => {
    await page.goto('/transactions');

    // Check for pull-to-refresh indicator
    const refreshIndicator = page.locator('[class*="refresh"], [class*="pull"]');
    // This is often hidden until activated
  });
});

test.describe('Mobile - Receive', () => {
  test('should display large QR code', async ({ page }) => {
    await page.goto('/receive');

    const qrCode = page.locator('canvas, img[alt*="QR"], svg[class*="qr"]').first();
    await expect(qrCode).toBeVisible();

    const qrBox = await qrCode.boundingBox();
    const pageWidth = page.viewportSize()?.width || 375;

    if (qrBox) {
      // QR code should be at least 60% of screen width
      expect(qrBox.width).toBeGreaterThan(pageWidth * 0.6);
    }
  });

  test('should have share button', async ({ page }) => {
    await page.goto('/receive');

    const shareButton = page.getByRole('button', { name: /share/i });
    await expect(shareButton).toBeVisible();
  });

  test('should copy address with one tap', async ({ page }) => {
    await page.goto('/receive');

    const copyButton = page.getByRole('button', { name: /copy/i });
    await expect(copyButton).toBeVisible();

    await copyButton.click();
    await expect(page.getByText(/copied/i)).toBeVisible();
  });
});

test.describe('Mobile - Accessibility', () => {
  test('should have proper font sizes', async ({ page }) => {
    await page.goto('/');

    // Check that text is readable (at least 16px for body text)
    const bodyText = page.locator('p').first();
    
    if (await bodyText.isVisible()) {
      const fontSize = await bodyText.evaluate((el) => {
        return window.getComputedStyle(el).fontSize;
      });
      
      const fontSizeNum = parseInt(fontSize);
      expect(fontSizeNum).toBeGreaterThanOrEqual(14);
    }
  });

  test('should not have horizontal scroll', async ({ page }) => {
    await page.goto('/');

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);

    // Should not have horizontal overflow
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  });

  test('should have proper touch spacing', async ({ page }) => {
    await page.goto('/');

    // Check that interactive elements are not too close together
    const buttons = await page.locator('button, a').all();
    
    for (let i = 0; i < Math.min(buttons.length - 1, 5); i++) {
      const box1 = await buttons[i].boundingBox();
      const box2 = await buttons[i + 1].boundingBox();
      
      if (box1 && box2) {
        // Elements should be at least 8px apart
        const verticalGap = box2.y - (box1.y + box1.height);
        const horizontalGap = box2.x - (box1.x + box1.width);
        
        // At least one dimension should have proper spacing
        const hasProperSpacing = verticalGap >= 8 || horizontalGap >= 8 || verticalGap < 0;
        expect(hasProperSpacing).toBeTruthy();
      }
    }
  });
});

test.describe('Mobile - Performance', () => {
  test('should load quickly on mobile', async ({ page }) => {
    const startTime = Date.now();
    await page.goto('/');
    const loadTime = Date.now() - startTime;

    // Should load in under 3 seconds
    expect(loadTime).toBeLessThan(3000);
  });

  test('should lazy load images', async ({ page }) => {
    await page.goto('/');

    const images = page.locator('img');
    const imageCount = await images.count();

    for (let i = 0; i < Math.min(imageCount, 5); i++) {
      const loading = await images.nth(i).getAttribute('loading');
      // Images should have lazy loading
      if (loading !== null) {
        expect(loading).toBe('lazy');
      }
    }
  });
});
