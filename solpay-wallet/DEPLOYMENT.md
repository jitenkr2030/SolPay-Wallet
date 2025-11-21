# Deployment Guide

Complete deployment guide for SolPay Wallet across all environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Backend API Deployment](#backend-api-deployment)
- [Web Frontend Deployment](#web-frontend-deployment)
- [Merchant Dashboard Deployment](#merchant-dashboard-deployment)
- [Mobile App Deployment](#mobile-app-deployment)
- [Monitoring & Maintenance](#monitoring--maintenance)

## Prerequisites

### Required Tools

```bash
# Install Node.js 20+
node --version  # Should be >= 20.0.0

# Install Docker
docker --version

# Install kubectl (for Kubernetes)
kubectl version --client

# Install GitHub CLI
gh --version

# Install Vercel CLI
npm install -g vercel

# Install Expo CLI
npm install -g expo-cli eas-cli
```

### Required Accounts

- [x] GitHub account with repository access
- [x] Vercel account
- [x] Expo account
- [x] Cloud provider account (AWS/GCP/Azure)
- [x] Domain and SSL certificates
- [x] PostgreSQL database (managed service recommended)

## Environment Setup

### 1. Environment Variables

Create `.env` files for each environment:

**Backend API** (`packages/backend-api/.env.production`)
```env
# Database
DATABASE_URL=postgresql://user:pass@host:5432/solpay_prod
DATABASE_POOL_SIZE=20
DATABASE_SSL=true

# Authentication
JWT_SECRET=<generate-strong-secret>
JWT_EXPIRES_IN=7d

# Solana
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet-beta

# Redis (for caching)
REDIS_URL=redis://host:6379

# API Configuration
PORT=3000
NODE_ENV=production
API_RATE_LIMIT=100
CORS_ORIGINS=https://wallet.solpay.com,https://merchant.solpay.com

# Monitoring
SENTRY_DSN=<your-sentry-dsn>
LOG_LEVEL=info
```

**Web Frontend** (`apps/web-frontend/.env.production`)
```env
NEXT_PUBLIC_API_URL=https://api.solpay.com
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_EXPLORER_URL=https://explorer.solana.com
```

**Merchant Dashboard** (`apps/merchant-dashboard/.env.production`)
```env
NEXT_PUBLIC_API_URL=https://api.solpay.com
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
```

**Mobile App** (`apps/mobile/.env.production`)
```env
EXPO_PUBLIC_API_URL=https://api.solpay.com
EXPO_PUBLIC_SOLANA_NETWORK=mainnet-beta
```

### 2. Secrets Management

**Generate secrets:**
```bash
# JWT Secret
openssl rand -hex 64

# API Keys
openssl rand -base64 32

# Webhook secrets
openssl rand -hex 32
```

## Backend API Deployment

### Option 1: Docker Deployment

**1. Build Docker image:**
```bash
cd /path/to/solpay-wallet
docker build -f docker/Dockerfile.backend -t solpay-backend:latest .
```

**2. Run container:**
```bash
docker run -d \
  --name solpay-backend \
  -p 3000:3000 \
  --env-file packages/backend-api/.env.production \
  solpay-backend:latest
```

**3. Using Docker Compose:**
```bash
cd docker
docker-compose up -d backend
```

### Option 2: Kubernetes Deployment

**1. Create ConfigMap:**
```bash
kubectl create configmap backend-config \
  --from-env-file=packages/backend-api/.env.production
```

**2. Create Secret:**
```bash
kubectl create secret generic backend-secrets \
  --from-literal=jwt-secret=<your-secret> \
  --from-literal=database-url=<your-db-url>
```

**3. Apply deployment:**
```bash
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/backend-service.yaml
kubectl apply -f k8s/backend-ingress.yaml
```

**4. Verify deployment:**
```bash
kubectl get pods -l app=solpay-backend
kubectl logs -f deployment/solpay-backend
```

### Option 3: Cloud Platform Deployment

**AWS ECS:**
```bash
# Create task definition
aws ecs register-task-definition \
  --cli-input-json file://aws/backend-task-definition.json

# Create service
aws ecs create-service \
  --cluster solpay-cluster \
  --service-name backend-service \
  --task-definition solpay-backend \
  --desired-count 2
```

**Google Cloud Run:**
```bash
# Build and push image
gcloud builds submit --tag gcr.io/PROJECT-ID/backend

# Deploy
gcloud run deploy solpay-backend \
  --image gcr.io/PROJECT-ID/backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Database Migration

**Run migrations:**
```bash
cd packages/backend-api

# Check migration status
npm run typeorm migration:show

# Run pending migrations
npm run typeorm migration:run

# Revert if needed
npm run typeorm migration:revert
```

## Web Frontend Deployment

### Option 1: Vercel (Recommended)

**1. Install Vercel CLI:**
```bash
npm install -g vercel
```

**2. Login and link project:**
```bash
cd apps/web-frontend
vercel login
vercel link
```

**3. Set environment variables:**
```bash
vercel env add NEXT_PUBLIC_API_URL production
vercel env add NEXT_PUBLIC_SOLANA_NETWORK production
```

**4. Deploy:**
```bash
# Deploy to production
vercel --prod

# Or use GitHub integration (automatic)
```

### Option 2: Self-Hosted with Docker

**1. Build image:**
```bash
docker build -f docker/Dockerfile.web -t solpay-web:latest .
```

**2. Run container:**
```bash
docker run -d \
  --name solpay-web \
  -p 3001:3001 \
  --env-file apps/web-frontend/.env.production \
  solpay-web:latest
```

### Option 3: Static Export + CDN

**1. Build static site:**
```bash
cd apps/web-frontend
npm run build
npm run export
```

**2. Upload to S3/CloudFront:**
```bash
aws s3 sync out/ s3://solpay-web-bucket
aws cloudfront create-invalidation \
  --distribution-id DISTRIBUTION_ID \
  --paths "/*"
```

## Merchant Dashboard Deployment

**Same as Web Frontend** - Follow the same deployment options.

Configuration differences:
- Different domain: `merchant.solpay.com`
- Different Vercel project
- Port 3002 for Docker deployment

## Mobile App Deployment

### iOS App Store

**1. Configure EAS Build:**
```bash
cd apps/mobile
eas build:configure
```

**2. Create production build:**
```bash
eas build --platform ios --profile production
```

**3. Submit to App Store:**
```bash
eas submit --platform ios --latest
```

**Manual steps:**
- Prepare App Store Connect listing
- Add screenshots and descriptions
- Submit for review
- Monitor review status

### Android Play Store

**1. Create production build:**
```bash
eas build --platform android --profile production
```

**2. Submit to Play Store:**
```bash
eas submit --platform android --latest
```

**Manual steps:**
- Create Play Console listing
- Add store listing details
- Set up pricing and distribution
- Submit for review

### Over-The-Air (OTA) Updates

**Publish updates without app store submission:**

```bash
# Production update
eas update --branch production --message "Bug fixes"

# Preview update
eas update --branch preview --message "New features"
```

## SSL/TLS Configuration

### Let's Encrypt with Certbot

```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d api.solpay.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Nginx Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name api.solpay.com;

    ssl_certificate /etc/letsencrypt/live/api.solpay.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.solpay.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Load Balancing

### AWS Application Load Balancer

```bash
# Create load balancer
aws elbv2 create-load-balancer \
  --name solpay-alb \
  --subnets subnet-xxx subnet-yyy \
  --security-groups sg-xxx

# Create target group
aws elbv2 create-target-group \
  --name solpay-backend-tg \
  --protocol HTTP \
  --port 3000 \
  --vpc-id vpc-xxx \
  --health-check-path /health
```

### Kubernetes Ingress

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: solpay-ingress
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  tls:
  - hosts:
    - api.solpay.com
    secretName: api-tls
  rules:
  - host: api.solpay.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: backend-service
            port:
              number: 3000
```

## Monitoring & Maintenance

### Health Checks

**Backend API:**
```bash
curl https://api.solpay.com/health
# Expected: {"status":"ok","database":"connected"}
```

**Automated monitoring:**
```bash
# Using uptime monitoring service
curl -X POST https://api.uptimerobot.com/v2/newMonitor \
  -d "api_key=YOUR_API_KEY" \
  -d "url=https://api.solpay.com/health" \
  -d "type=1"
```

### Logging

**Centralized logging with ELK Stack:**

```yaml
# docker-compose.yml
services:
  elasticsearch:
    image: elasticsearch:8.11.0
  
  logstash:
    image: logstash:8.11.0
    
  kibana:
    image: kibana:8.11.0
```

**Application logging:**
```typescript
// Configure Winston/Pino
logger.info('Request processed', {
  method: req.method,
  path: req.path,
  duration: Date.now() - startTime
});
```

### Backup Strategy

**Database backups:**
```bash
# Automated daily backups
pg_dump -h localhost -U postgres solpay_prod > backup_$(date +%Y%m%d).sql

# Upload to S3
aws s3 cp backup_$(date +%Y%m%d).sql s3://solpay-backups/
```

**Recovery:**
```bash
# Restore from backup
psql -h localhost -U postgres solpay_prod < backup_20251119.sql
```

### Rollback Procedure

**Docker deployment:**
```bash
# List previous images
docker images solpay-backend

# Rollback to previous version
docker stop solpay-backend
docker rm solpay-backend
docker run -d --name solpay-backend solpay-backend:previous-tag
```

**Kubernetes deployment:**
```bash
# Rollback to previous revision
kubectl rollout undo deployment/solpay-backend

# Rollback to specific revision
kubectl rollout undo deployment/solpay-backend --to-revision=3
```

**Vercel deployment:**
```bash
# List deployments
vercel ls

# Promote previous deployment
vercel promote deployment-url
```

## Performance Optimization

### CDN Configuration

**CloudFlare setup:**
- Enable auto-minification
- Enable Brotli compression
- Configure caching rules
- Enable HTTP/3

**Cache headers:**
```nginx
location /static/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### Database Optimization

```sql
-- Create indexes
CREATE INDEX idx_transactions_merchant ON transactions(merchant_id);
CREATE INDEX idx_invoices_status ON invoices(status);

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM invoices WHERE status = 'pending';
```

## Security Checklist

- [ ] SSL/TLS certificates configured
- [ ] Environment variables secured
- [ ] Database connections encrypted
- [ ] API rate limiting enabled
- [ ] CORS properly configured
- [ ] Secrets rotation scheduled
- [ ] Security headers configured
- [ ] DDoS protection enabled
- [ ] Backup systems tested
- [ ] Monitoring alerts configured

## Troubleshooting

### Common Issues

**Issue: Database connection failed**
```bash
# Check connection
psql $DATABASE_URL

# Check firewall rules
telnet db-host 5432
```

**Issue: High memory usage**
```bash
# Monitor resources
docker stats

# Check Node.js heap
node --max-old-space-size=4096 app.js
```

**Issue: Slow API responses**
```bash
# Enable query logging
# Check slow queries in logs
# Add database indexes
# Enable Redis caching
```

---

**Last Updated:** 2025-11-19  
**Support:** devops@solpay.com
