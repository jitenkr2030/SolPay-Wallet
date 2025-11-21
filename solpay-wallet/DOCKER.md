# Docker Deployment Guide

Complete guide for deploying SolPay Wallet using Docker and Docker Compose.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [Deployment Environments](#deployment-environments)
- [Services](#services)
- [Monitoring](#monitoring)
- [Backup & Restore](#backup--restore)
- [Troubleshooting](#troubleshooting)

## Prerequisites

- Docker Engine 20.10+ installed
- Docker Compose 2.0+ installed
- At least 4GB RAM available
- 20GB free disk space

### Install Docker

**Ubuntu/Debian:**
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
```

**macOS:**
```bash
brew install --cask docker
```

**Windows:**
Download Docker Desktop from https://www.docker.com/products/docker-desktop

## Quick Start

### 1. Clone and Configure

```bash
# Clone repository
git clone <repository-url>
cd solpay-wallet

# Create environment file
cp .env.docker .env

# Edit .env with your configuration
nano .env
```

### 2. Deploy

```bash
# Development environment
./scripts/docker-deploy.sh dev

# Production environment
./scripts/docker-deploy.sh prod
```

### 3. Verify Deployment

```bash
# Check running containers
docker-compose ps

# View logs
docker-compose logs -f

# Test backend API
curl http://localhost:3000/health
```

## Configuration

### Environment Variables

Edit `.env` file with your configuration:

```env
# PostgreSQL
POSTGRES_DB=solpay
POSTGRES_USER=solpay
POSTGRES_PASSWORD=your_secure_password

# Redis
REDIS_PASSWORD=your_redis_password

# Backend
JWT_SECRET=your_jwt_secret_minimum_32_chars
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet-beta
```

### SSL Certificates

For HTTPS in production:

```bash
# Create SSL directory
mkdir -p nginx/ssl

# Generate self-signed certificate (development)
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/key.pem \
  -out nginx/ssl/cert.pem

# Or use Let's Encrypt (production)
# See: https://letsencrypt.org/getting-started/
```

## Deployment Environments

### Development

Includes PgAdmin and Redis Commander for easier development:

```bash
./scripts/docker-deploy.sh dev
```

**Access:**
- Backend API: http://localhost:3000
- PgAdmin: http://localhost:5050 (admin@solpay.local / admin123)
- Redis Commander: http://localhost:8081

**Features:**
- Hot reload enabled
- Debug logging
- Development tools included

### Staging

Similar to production but with relaxed resource limits:

```bash
docker-compose up -d
```

### Production

Optimized for performance and security:

```bash
./scripts/docker-deploy.sh prod
```

**Features:**
- Multi-instance backend (2 replicas)
- Resource limits enforced
- Optimized PostgreSQL settings
- Rate limiting via Nginx
- Health checks enabled

## Services

### Backend API

**Container:** `solpay-backend`  
**Port:** 3000  
**Health Check:** http://localhost:3000/health

```bash
# View logs
docker-compose logs -f backend-api

# Execute commands
docker-compose exec backend-api npm run migrate

# Restart
docker-compose restart backend-api
```

### PostgreSQL

**Container:** `solpay-postgres`  
**Port:** 5432

```bash
# Access database
docker-compose exec postgres psql -U solpay

# Create backup
docker-compose exec postgres pg_dump -U solpay solpay > backup.sql

# Restore backup
docker-compose exec -T postgres psql -U solpay solpay < backup.sql
```

### Redis

**Container:** `solpay-redis`  
**Port:** 6379

```bash
# Access Redis CLI
docker-compose exec redis redis-cli -a your_redis_password

# Monitor commands
docker-compose exec redis redis-cli -a your_redis_password MONITOR

# Check info
docker-compose exec redis redis-cli -a your_redis_password INFO
```

### Nginx

**Container:** `solpay-nginx`  
**Ports:** 80 (HTTP), 443 (HTTPS)

```bash
# Reload configuration
docker-compose exec nginx nginx -s reload

# Test configuration
docker-compose exec nginx nginx -t

# View access logs
docker-compose logs nginx | grep "GET\|POST"
```

## Monitoring

### Container Stats

```bash
# Real-time stats
docker stats

# Specific container
docker stats solpay-backend
```

### Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend-api

# Last 100 lines
docker-compose logs --tail=100 backend-api

# Since timestamp
docker-compose logs --since 2024-01-01T00:00:00
```

### Health Checks

```bash
# Check all services
docker-compose ps

# Backend health
curl http://localhost:3000/health

# Database health
docker-compose exec postgres pg_isready -U solpay
```

## Backup & Restore

### Automated Backups

```bash
# Run backup
./scripts/docker-backup.sh

# Backups are stored in ./backups/
# Old backups (7+ days) are automatically cleaned
```

### Manual Backup

**PostgreSQL:**
```bash
# Create backup
docker-compose exec postgres pg_dump -U solpay solpay | gzip > backup_$(date +%Y%m%d).sql.gz

# Restore backup
gunzip < backup_20240101.sql.gz | docker-compose exec -T postgres psql -U solpay solpay
```

**Redis:**
```bash
# Create backup
docker-compose exec redis redis-cli SAVE
docker cp solpay-redis:/data/dump.rdb ./redis_backup.rdb

# Restore backup
docker cp ./redis_backup.rdb solpay-redis:/data/dump.rdb
docker-compose restart redis
```

### Schedule Automatic Backups

Add to crontab:
```bash
# Backup daily at 2 AM
0 2 * * * cd /path/to/solpay-wallet && ./scripts/docker-backup.sh >> /var/log/solpay-backup.log 2>&1
```

## Scaling

### Horizontal Scaling

**Backend API:**
```bash
# Scale to 3 instances
docker-compose up -d --scale backend-api=3

# Or edit docker-compose.prod.yml:
deploy:
  replicas: 3
```

**Database Read Replicas:**
Add to `docker-compose.yml`:
```yaml
postgres-replica:
  image: postgres:15-alpine
  environment:
    POSTGRES_REPLICA_MODE: slave
    POSTGRES_MASTER_SERVICE: postgres
```

### Vertical Scaling

Edit `docker-compose.prod.yml`:
```yaml
backend-api:
  deploy:
    resources:
      limits:
        cpus: '4'
        memory: 4G
```

## Troubleshooting

### Container Won't Start

```bash
# Check logs
docker-compose logs backend-api

# Check container status
docker-compose ps

# Inspect container
docker inspect solpay-backend
```

### Database Connection Issues

```bash
# Test database connection
docker-compose exec backend-api nc -zv postgres 5432

# Check PostgreSQL logs
docker-compose logs postgres

# Verify credentials
docker-compose exec postgres psql -U solpay -c "SELECT 1"
```

### Out of Memory

```bash
# Check memory usage
docker stats --no-stream

# Increase Docker memory limit (Docker Desktop)
# Settings > Resources > Memory > 8GB

# Or reduce resource limits in docker-compose.prod.yml
```

### Port Already in Use

```bash
# Find process using port
lsof -i :3000

# Kill process
kill -9 <PID>

# Or change port in .env
BACKEND_PORT=3001
```

### Clean Start

```bash
# Stop all containers
docker-compose down

# Remove volumes (WARNING: deletes all data)
docker-compose down -v

# Remove images
docker-compose down --rmi all

# Fresh start
./scripts/docker-deploy.sh dev
```

## Performance Tuning

### PostgreSQL

Edit `docker-compose.prod.yml`:
```yaml
command: >
  postgres
  -c max_connections=300
  -c shared_buffers=4GB
  -c effective_cache_size=12GB
```

### Redis

```yaml
command: >
  redis-server
  --maxmemory 2gb
  --maxmemory-policy allkeys-lru
```

### Nginx

Edit `nginx/nginx.conf`:
```nginx
worker_processes auto;
worker_connections 8192;

# Enable HTTP/2
listen 443 ssl http2;
```

## Security Best Practices

1. **Change default passwords** in `.env`
2. **Use SSL certificates** from Let's Encrypt
3. **Enable firewall** and restrict ports
4. **Regular updates** via Dependabot
5. **Security scanning** with Trivy
6. **Limit container privileges**
7. **Use secrets management** (Docker Secrets, Vault)

## Production Checklist

- [ ] SSL certificates configured
- [ ] Environment variables set
- [ ] Firewall rules configured
- [ ] Backup strategy implemented
- [ ] Monitoring setup (Prometheus, Grafana)
- [ ] Log aggregation (ELK Stack, Loki)
- [ ] Resource limits defined
- [ ] Health checks verified
- [ ] Database migrations tested
- [ ] Rollback plan prepared

## Support

For issues and questions:
- GitHub Issues: <repository-url>/issues
- Documentation: See README.md
- Email: support@solpay.io

## License

MIT License - see LICENSE file
