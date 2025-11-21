#!/bin/bash

# SolPay Wallet - Docker Backup Script
# Creates backups of PostgreSQL database and Redis data

set -e

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
PROJECT_NAME="solpay-wallet"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}🔄 Starting backup process...${NC}"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Backup PostgreSQL
echo "📦 Backing up PostgreSQL database..."
docker-compose exec -T postgres pg_dump -U solpay solpay | gzip > "$BACKUP_DIR/postgres_${TIMESTAMP}.sql.gz"
echo -e "${GREEN}✓ PostgreSQL backup created: postgres_${TIMESTAMP}.sql.gz${NC}"

# Backup Redis
echo "📦 Backing up Redis data..."
docker-compose exec -T redis redis-cli --rdb /data/dump.rdb SAVE
docker cp solpay-redis:/data/dump.rdb "$BACKUP_DIR/redis_${TIMESTAMP}.rdb"
echo -e "${GREEN}✓ Redis backup created: redis_${TIMESTAMP}.rdb${NC}"

# Clean old backups (keep last 7 days)
echo "🗑️  Cleaning old backups (keeping last 7 days)..."
find "$BACKUP_DIR" -name "postgres_*.sql.gz" -mtime +7 -delete
find "$BACKUP_DIR" -name "redis_*.rdb" -mtime +7 -delete

# Show backup info
echo -e "\n${GREEN}✅ Backup completed!${NC}"
echo "Backup location: $BACKUP_DIR"
ls -lh "$BACKUP_DIR" | tail -5

echo -e "\n${YELLOW}💡 To restore:${NC}"
echo "  PostgreSQL: gunzip < $BACKUP_DIR/postgres_${TIMESTAMP}.sql.gz | docker-compose exec -T postgres psql -U solpay solpay"
echo "  Redis: docker cp $BACKUP_DIR/redis_${TIMESTAMP}.rdb solpay-redis:/data/dump.rdb && docker-compose restart redis"
