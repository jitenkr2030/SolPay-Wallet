#!/bin/bash

# Database migration script

set -e

echo "Running database migrations..."

cd packages/backend-api

# Run TypeORM migrations
npx typeorm migration:run -d dist/data-source.js

echo "✅ Migrations complete"
