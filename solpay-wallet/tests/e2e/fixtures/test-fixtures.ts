import { test as base, expect, APIRequestContext } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { Keypair, PublicKey } from '@solana/web3.js';

// Test user type
interface TestUser {
  email: string;
  password: string;
  name: string;
  token?: string;
}

// Test wallet type
interface TestWallet {
  publicKey: string;
  secretKey: Uint8Array;
}

// Extended test fixtures
interface TestFixtures {
  apiContext: APIRequestContext;
  testUser: TestUser;
  authenticatedUser: TestUser;
  testMerchant: TestUser;
  testWallet: TestWallet;
}

// Custom test with fixtures
export const test = base.extend<TestFixtures>({
  // API context for making requests
  apiContext: async ({ playwright }, use) => {
    const apiContext = await playwright.request.newContext({
      baseURL: process.env.API_URL || 'http://localhost:3000',
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
      },
    });
    await use(apiContext);
    await apiContext.dispose();
  },

  // Generate test user data
  testUser: async ({}, use) => {
    const user: TestUser = {
      email: faker.internet.email(),
      password: faker.internet.password({ length: 12 }),
      name: faker.person.fullName(),
    };
    await use(user);
  },

  // Create and authenticate user
  authenticatedUser: async ({ apiContext, testUser }, use) => {
    // Register user
    const registerResponse = await apiContext.post('/api/auth/register', {
      data: {
        email: testUser.email,
        password: testUser.password,
        name: testUser.name,
      },
    });
    expect(registerResponse.ok()).toBeTruthy();

    // Login to get token
    const loginResponse = await apiContext.post('/api/auth/login', {
      data: {
        email: testUser.email,
        password: testUser.password,
      },
    });
    expect(loginResponse.ok()).toBeTruthy();

    const { token } = await loginResponse.json();
    const authenticatedUser = { ...testUser, token };

    await use(authenticatedUser);

    // Cleanup: Delete user (if API supports it)
    // await apiContext.delete(`/api/users/${userId}`, {
    //   headers: { Authorization: `Bearer ${token}` },
    // });
  },

  // Create merchant user
  testMerchant: async ({ apiContext }, use) => {
    const merchant: TestUser = {
      email: faker.internet.email(),
      password: faker.internet.password({ length: 12 }),
      name: faker.company.name(),
    };

    // Register merchant
    const registerResponse = await apiContext.post('/api/auth/register', {
      data: {
        email: merchant.email,
        password: merchant.password,
        name: merchant.name,
        role: 'MERCHANT',
      },
    });
    expect(registerResponse.ok()).toBeTruthy();

    // Login to get token
    const loginResponse = await apiContext.post('/api/auth/login', {
      data: {
        email: merchant.email,
        password: merchant.password,
      },
    });
    expect(loginResponse.ok()).toBeTruthy();

    const { token } = await loginResponse.json();
    const authenticatedMerchant = { ...merchant, token };

    await use(authenticatedMerchant);
  },

  // Generate test wallet
  testWallet: async ({}, use) => {
    const keypair = Keypair.generate();
    const wallet: TestWallet = {
      publicKey: keypair.publicKey.toBase58(),
      secretKey: keypair.secretKey,
    };
    await use(wallet);
  },
});

export { expect } from '@playwright/test';
