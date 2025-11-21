-- Database Initialization Script
-- This script runs automatically when PostgreSQL container starts

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create custom types
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('USER', 'MERCHANT', 'ADMIN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE transaction_status AS ENUM ('PENDING', 'CONFIRMED', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create indexes for better performance (will be created by Prisma migrations)
-- This is just a placeholder for custom indexes if needed

-- Create function for updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE solpay TO solpay;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO solpay;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO solpay;

-- Set timezone
SET timezone = 'UTC';

-- Output success message
DO $$
BEGIN
    RAISE NOTICE 'Database initialized successfully!';
END $$;
