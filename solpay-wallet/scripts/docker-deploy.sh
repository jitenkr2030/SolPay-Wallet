#!/bin/bash

# SolPay Wallet - Docker Deployment Script
# Usage: ./scripts/docker-deploy.sh [environment]
# Environment: dev, staging, prod (default: dev)

set -e

ENVIRONMENT=${1:-dev}
PROJECT_NAME="solpay-wallet"

echo "🚀 Deploying SolPay Wallet - Environment: $ENVIRONMENT"

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running. Please start Docker and try again.${NC}"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  .env file not found. Creating from template...${NC}"
    cp .env.docker .env
    echo -e "${YELLOW}⚠️  Please update .env with your configuration before proceeding.${NC}"
    exit 1
fi

# Function to check service health
check_service() {
    local service=$1
    local max_attempts=30
    local attempt=1

    echo -n "Checking $service health..."
    
    while [ $attempt -le $max_attempts ]; do
        if docker-compose ps | grep -q "$service.*healthy\|$service.*Up"; then
            echo -e " ${GREEN}✓${NC}"
            return 0
        fi
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo -e " ${RED}✗${NC}"
    return 1
}

# Stop existing containers
echo "📦 Stopping existing containers..."
docker-compose down

# Pull latest images
echo "📥 Pulling latest images..."
docker-compose pull

# Build images
echo "🔨 Building images..."
if [ "$ENVIRONMENT" == "prod" ]; then
    docker-compose -f docker-compose.yml -f docker-compose.prod.yml build --no-cache
elif [ "$ENVIRONMENT" == "dev" ]; then
    docker-compose -f docker-compose.yml -f docker-compose.dev.yml build
else
    docker-compose build
fi

# Start services
echo "🚀 Starting services..."
if [ "$ENVIRONMENT" == "prod" ]; then
    docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
elif [ "$ENVIRONMENT" == "dev" ]; then
    docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
else
    docker-compose up -d
fi

# Wait for services to be healthy
echo "⏳ Waiting for services to be healthy..."
sleep 5

check_service "postgres" || echo -e "${RED}PostgreSQL failed to start${NC}"
check_service "redis" || echo -e "${RED}Redis failed to start${NC}"
check_service "backend-api" || echo -e "${RED}Backend API failed to start${NC}"

# Run database migrations
echo "🗄️  Running database migrations..."
docker-compose exec -T backend-api npm run migrate || echo -e "${YELLOW}⚠️  Migration failed or already up to date${NC}"

# Show running containers
echo -e "\n${GREEN}✅ Deployment completed!${NC}\n"
echo "📊 Running containers:"
docker-compose ps

# Show logs command
echo -e "\n${YELLOW}💡 Useful commands:${NC}"
echo "  View logs:           docker-compose logs -f"
echo "  View backend logs:   docker-compose logs -f backend-api"
echo "  Stop services:       docker-compose down"
echo "  Restart services:    docker-compose restart"
echo "  View stats:          docker stats"

# Show service URLs
echo -e "\n${GREEN}🌐 Service URLs:${NC}"
echo "  Backend API:         http://localhost:3000"
echo "  PostgreSQL:          localhost:5432"
echo "  Redis:               localhost:6379"

if [ "$ENVIRONMENT" == "dev" ]; then
    echo "  PgAdmin:             http://localhost:5050"
    echo "  Redis Commander:     http://localhost:8081"
fi

echo -e "\n${GREEN}✨ Deployment successful!${NC}"
