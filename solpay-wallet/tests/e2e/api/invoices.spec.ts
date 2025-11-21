import { test, expect } from '../fixtures/test-fixtures';
import { generateInvoice } from '../utils/helpers';

test.describe('Invoices API', () => {
  test('should create an invoice', async ({ apiContext, testMerchant }) => {
    const invoiceData = generateInvoice();

    const response = await apiContext.post('/api/invoices', {
      data: invoiceData,
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const invoice = await response.json();
    expect(invoice.id).toBeDefined();
    expect(invoice.amount).toBe(invoiceData.amount);
    expect(invoice.status).toBe('PENDING');
  });

  test('should list merchant invoices', async ({ apiContext, testMerchant }) => {
    // Create a few invoices
    for (let i = 0; i < 3; i++) {
      await apiContext.post('/api/invoices', {
        data: generateInvoice(),
        headers: {
          Authorization: `Bearer ${testMerchant.token}`,
        },
      });
    }

    const response = await apiContext.get('/api/invoices', {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.invoices).toBeDefined();
    expect(data.invoices.length).toBeGreaterThanOrEqual(3);
  });

  test('should get invoice by ID', async ({ apiContext, testMerchant }) => {
    // Create an invoice
    const createResponse = await apiContext.post('/api/invoices', {
      data: generateInvoice(),
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { id } = await createResponse.json();

    // Get invoice
    const response = await apiContext.get(`/api/invoices/${id}`, {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const invoice = await response.json();
    expect(invoice.id).toBe(id);
  });

  test('should get invoice payment info (public)', async ({ apiContext, testMerchant }) => {
    // Create an invoice
    const createResponse = await apiContext.post('/api/invoices', {
      data: generateInvoice(),
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { id } = await createResponse.json();

    // Get payment info (no auth required)
    const response = await apiContext.get(`/api/invoices/${id}/pay`);

    expect(response.ok()).toBeTruthy();
    const paymentInfo = await response.json();
    expect(paymentInfo.amount).toBeDefined();
    expect(paymentInfo.recipient).toBeDefined();
    expect(paymentInfo.reference).toBeDefined();
  });

  test('should cancel an invoice', async ({ apiContext, testMerchant }) => {
    // Create an invoice
    const createResponse = await apiContext.post('/api/invoices', {
      data: generateInvoice(),
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { id } = await createResponse.json();

    // Cancel invoice
    const response = await apiContext.post(`/api/invoices/${id}/cancel`, {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const invoice = await response.json();
    expect(invoice.status).toBe('CANCELLED');
  });

  test('should filter invoices by status', async ({ apiContext, testMerchant }) => {
    const response = await apiContext.get('/api/invoices?status=PENDING', {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    data.invoices.forEach((invoice: any) => {
      expect(invoice.status).toBe('PENDING');
    });
  });

  test('should paginate invoices', async ({ apiContext, testMerchant }) => {
    const response = await apiContext.get('/api/invoices?page=1&limit=5', {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.invoices.length).toBeLessThanOrEqual(5);
    expect(data.pagination).toBeDefined();
    expect(data.pagination.page).toBe(1);
    expect(data.pagination.limit).toBe(5);
  });

  test('should reject invoice creation without auth', async ({ apiContext }) => {
    const response = await apiContext.post('/api/invoices', {
      data: generateInvoice(),
    });

    expect(response.status()).toBe(401);
  });

  test('should validate invoice amount', async ({ apiContext, testMerchant }) => {
    const response = await apiContext.post('/api/invoices', {
      data: {
        amount: -10, // Invalid amount
        memo: 'Test',
      },
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.status()).toBe(400);
  });
});
