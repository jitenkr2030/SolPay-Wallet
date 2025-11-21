#!/bin/bash

# Development setup script for SolPay Wallet

set -e

echo "🚀 Setting up SolPay Wallet development environment..."

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 18+ is required. Please upgrade."
    exit 1
fi

echo "✅ Node.js version check passed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build shared library
echo "🔨 Building shared library..."
npm run build:shared

# Copy environment file
if [ ! -f .env ]; then
    echo "📝 Creating .env file from example..."
    cp .env.example .env
    echo "⚠️  Please update .env with your configuration"
fi

# Check if Docker is available
if command -v docker &> /dev/null; then
    echo "🐳 Docker detected. You can start services with:"
    echo "   npm run docker:up"
else
    echo "⚠️  Docker not found. Install Docker to run database services."
fi

echo ""
echo "✨ Setup complete! Available commands:"
echo ""
echo "  npm run dev:api        - Start backend API (port 3001)"
echo "  npm run dev:web        - Start web frontend (port 3000)"
echo "  npm run dev:merchant   - Start merchant dashboard (port 3002)"
echo "  npm run dev:mobile     - Start mobile app (Expo)"
echo ""
echo "  npm run docker:up      - Start PostgreSQL & Redis"
echo "  npm run docker:down    - Stop Docker services"
echo ""
echo "📖 See README.md for more information"
