/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@solpay/shared', '@solpay/ui'],
};

module.exports = nextConfig;
