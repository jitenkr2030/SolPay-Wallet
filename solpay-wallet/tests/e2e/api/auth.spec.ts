import { test, expect } from '../fixtures/test-fixtures';
import { generateUser } from '../utils/helpers';

test.describe('Authentication API', () => {
  test('should register a new user', async ({ apiContext }) => {
    const user = generateUser();

    const response = await apiContext.post('/api/auth/register', {
      data: {
        email: user.email,
        password: user.password,
        name: user.name,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.user).toBeDefined();
    expect(data.user.email).toBe(user.email);
    expect(data.token).toBeDefined();
  });

  test('should not register with existing email', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.post('/api/auth/register', {
      data: {
        email: authenticatedUser.email,
        password: 'newpassword123',
        name: 'Another User',
      },
    });

    expect(response.status()).toBe(400);
    const data = await response.json();
    expect(data.error).toContain('exists');
  });

  test('should login with valid credentials', async ({ apiContext, testUser }) => {
    // First register
    await apiContext.post('/api/auth/register', {
      data: {
        email: testUser.email,
        password: testUser.password,
        name: testUser.name,
      },
    });

    // Then login
    const response = await apiContext.post('/api/auth/login', {
      data: {
        email: testUser.email,
        password: testUser.password,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.token).toBeDefined();
    expect(data.user.email).toBe(testUser.email);
  });

  test('should not login with invalid password', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.post('/api/auth/login', {
      data: {
        email: authenticatedUser.email,
        password: 'wrongpassword',
      },
    });

    expect(response.status()).toBe(401);
  });

  test('should get current user with valid token', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.email).toBe(authenticatedUser.email);
  });

  test('should reject invalid token', async ({ apiContext }) => {
    const response = await apiContext.get('/api/auth/me', {
      headers: {
        Authorization: 'Bearer invalid-token',
      },
    });

    expect(response.status()).toBe(401);
  });

  test('should refresh token', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.post('/api/auth/refresh', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.token).toBeDefined();
    expect(data.token).not.toBe(authenticatedUser.token);
  });

  test('should logout successfully', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.post('/api/auth/logout', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
  });
});
