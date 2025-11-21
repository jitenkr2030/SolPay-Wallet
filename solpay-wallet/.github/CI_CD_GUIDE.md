# CI/CD Pipeline Documentation

Complete guide for the SolPay Wallet automated testing and deployment pipelines.

## Overview

The SolPay Wallet project uses GitHub Actions for continuous integration and continuous deployment. Our CI/CD pipeline automates:

- Code quality checks
- Automated testing
- Security scanning
- Docker image building
- Deployment to staging and production
- Mobile app builds and distribution

## Workflows

### 1. Backend API (`backend-api.yml`)

**Triggers:**
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop`
- Changes in `packages/backend-api/**`

**Jobs:**
- **Test & Lint**: Runs ESLint, TypeScript checks, and Jest tests
- **Build & Push**: Creates Docker images and pushes to GitHub Container Registry
- **Deploy Staging**: Deploys to staging environment (develop branch)
- **Deploy Production**: Deploys to production (main branch)

**Environment Variables Required:**
```env
DATABASE_URL=postgresql://user:pass@host:5432/db
JWT_SECRET=your-secret-key
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

### 2. Web Frontend (`web-frontend.yml`)

**Triggers:**
- Push to `main` or `develop`
- Pull requests
- Changes in `apps/web-frontend/**`

**Jobs:**
- **Test & Lint**: Code quality and type checking
- **Lighthouse**: Performance and accessibility audits (PR only)
- **Deploy Vercel**: Automatic deployment to Vercel
- **Deploy Docker**: Docker image for self-hosting

**Secrets Required:**
- `VERCEL_TOKEN`: Vercel API token
- `VERCEL_ORG_ID`: Your Vercel organization ID
- `VERCEL_PROJECT_ID`: Project ID for web frontend

### 3. Merchant Dashboard (`merchant-dashboard.yml`)

**Triggers:**
- Push to `main` or `develop`
- Pull requests
- Changes in `apps/merchant-dashboard/**`

**Jobs:**
- **Test & Lint**: Quality checks
- **Deploy Vercel**: Deployment to Vercel
- **Deploy Docker**: Container image creation

**Secrets Required:**
- `VERCEL_MERCHANT_TOKEN`: Vercel API token
- `VERCEL_MERCHANT_PROJECT_ID`: Merchant dashboard project ID

### 4. Mobile App (`mobile.yml`)

**Triggers:**
- Push to `main` or `develop`
- Pull requests
- Changes in `apps/mobile/**`

**Jobs:**
- **Test & Lint**: Code validation
- **Build Android**: APK/AAB builds for Android
- **Build iOS**: IPA builds for iOS
- **Publish Production**: Submit to Play Store and App Store
- **Update OTA**: Over-the-air updates via Expo

**Secrets Required:**
- `EXPO_TOKEN`: Expo account token
- App store credentials (configured in EAS)

### 5. PR Quality Checks (`pr-checks.yml`)

**Triggers:**
- All pull requests

**Jobs:**
- **PR Info**: Display pull request information
- **Commit Messages**: Validate conventional commits
- **Changed Files**: Detect which components changed
- **Security Scan**: Trivy vulnerability scanning
- **Dependency Review**: Check for risky dependencies
- **Code Quality**: SonarCloud analysis
- **PR Size Check**: Warn on large PRs
- **Auto Label**: Apply labels based on changes
- **PR Description**: Validate completeness

**Secrets Required:**
- `SONAR_TOKEN`: SonarCloud authentication

### 6. Release (`release.yml`)

**Triggers:**
- Push tags matching `v*.*.*` (e.g., v1.0.0)

**Jobs:**
- **Create Release**: Generate GitHub release with changelog
- **Publish Docker**: Push tagged Docker images
- **Publish NPM**: Release shared packages
- **Notify**: Send Slack notifications

**Secrets Required:**
- `NPM_TOKEN`: NPM registry token
- `SLACK_WEBHOOK`: Slack incoming webhook URL

### 7. Nightly Security Scan (`nightly-security.yml`)

**Triggers:**
- Scheduled daily at 2 AM UTC
- Manual workflow dispatch

**Jobs:**
- **Security Scan**: Trivy and npm audit
- **License Compliance**: Check for forbidden licenses
- **Dependency Updates**: Report outdated packages

**Creates:**
- Security scan artifacts (retained 30 days)
- GitHub issues for vulnerabilities and outdated dependencies

## Setup Guide

### 1. Repository Secrets

Navigate to: `Settings` → `Secrets and variables` → `Actions`

Add the following secrets:

**Required for all:**
```
GITHUB_TOKEN (automatically provided)
```

**For Vercel deployments:**
```
VERCEL_TOKEN=<your-vercel-token>
VERCEL_ORG_ID=<your-org-id>
VERCEL_PROJECT_ID=<web-frontend-project-id>
VERCEL_MERCHANT_TOKEN=<merchant-token>
VERCEL_MERCHANT_PROJECT_ID=<merchant-project-id>
```

**For mobile builds:**
```
EXPO_TOKEN=<expo-account-token>
```

**For code quality:**
```
SONAR_TOKEN=<sonarcloud-token>
```

**For releases:**
```
NPM_TOKEN=<npm-registry-token>
SLACK_WEBHOOK=<slack-webhook-url>
```

### 2. Environment Configuration

**Staging Environment:**
- Name: `staging`
- URL: https://staging.solpay.com
- Protection rules: None
- Auto-deploy: develop branch

**Production Environment:**
- Name: `production`
- URL: https://solpay.com
- Protection rules: Required reviewers
- Auto-deploy: main branch (after approval)

### 3. Branch Protection Rules

**Main Branch:**
```
- Require pull request reviews (2 approvals)
- Require status checks to pass
  ✓ test (backend-api)
  ✓ test (web-frontend)
  ✓ test (merchant-dashboard)
  ✓ test (mobile)
  ✓ security-scan
- Require signed commits
- Include administrators
- Do not allow force pushes
```

**Develop Branch:**
```
- Require pull request reviews (1 approval)
- Require status checks to pass
- Allow force pushes (with conditions)
```

## Workflow Diagrams

### Standard PR Flow

```
Developer creates PR
    ↓
PR Checks run
    ├── Lint & Type Check
    ├── Unit Tests
    ├── Security Scan
    ├── Dependency Review
    └── Code Quality
    ↓
Reviews & Approval
    ↓
Merge to develop
    ↓
Auto-deploy to Staging
    ↓
Testing in Staging
    ↓
Merge to main
    ↓
Auto-deploy to Production
```

### Release Flow

```
Tag version (v1.0.0)
    ↓
Release workflow triggers
    ├── Generate changelog
    ├── Create GitHub release
    ├── Build Docker images
    ├── Publish to registries
    └── Send notifications
    ↓
Manual approval (if required)
    ↓
Production deployment
```

## Monitoring & Notifications

### Build Status

Check workflow status:
```bash
# List recent workflow runs
gh run list

# View specific run
gh run view <run-id>

# Watch live logs
gh run watch
```

### Artifacts

Build artifacts are retained for:
- Test coverage: 7 days
- Security scans: 30 days
- Build artifacts: 7 days

### Notifications

Failures are reported via:
- GitHub Actions UI
- Email (to committers)
- Slack (production failures)

## Debugging Failed Builds

### 1. Check Logs

```bash
# Download logs
gh run view <run-id> --log

# View specific job
gh run view <run-id> --job <job-id>
```

### 2. Common Issues

**Test Failures:**
```bash
# Run tests locally
cd packages/backend-api
npm test

# Run with coverage
npm run test:cov
```

**Build Failures:**
```bash
# Check TypeScript errors
npm run build

# Verify dependencies
npm ci
```

**Docker Issues:**
```bash
# Test Docker build locally
docker build -f docker/Dockerfile.backend .

# Check Docker logs
docker logs <container-id>
```

### 3. Re-run Failed Jobs

```bash
# Re-run failed jobs only
gh run rerun <run-id> --failed

# Re-run entire workflow
gh run rerun <run-id>
```

## Performance Optimization

### Cache Strategy

- **Node modules**: Cached per package.json hash
- **Docker layers**: GitHub Actions cache
- **Build outputs**: Uploaded as artifacts

### Parallel Execution

Jobs run in parallel when possible:
```yaml
jobs:
  test-backend:
    # Runs independently
  
  test-frontend:
    # Runs in parallel with backend
  
  deploy:
    needs: [test-backend, test-frontend]
    # Waits for both tests
```

## Security Best Practices

1. **Never commit secrets**: Use GitHub Secrets
2. **Scan dependencies**: Automated via Dependabot
3. **Sign commits**: Enable GPG signing
4. **Limit permissions**: Use `permissions` in workflows
5. **Review dependencies**: Check Dependabot PRs

## Maintenance

### Weekly Tasks

- Review Dependabot PRs
- Check security scan results
- Monitor build times
- Review failed builds

### Monthly Tasks

- Update workflow actions to latest versions
- Review and optimize cache usage
- Audit secret rotation
- Check quota usage

## Cost Optimization

### GitHub Actions Minutes

Free tier: 2,000 minutes/month

**Optimization strategies:**
- Use caching effectively
- Skip unnecessary jobs
- Run tests in parallel
- Use self-hosted runners for heavy workloads

### Monitoring Usage

```bash
# Check workflow billing
gh api /repos/:owner/:repo/actions/runs --jq '.total_count'
```

## Troubleshooting

### Issue: Workflow not triggering

**Check:**
- Path filters in workflow file
- Branch protection rules
- Workflow permissions

### Issue: Secrets not available

**Check:**
- Secret names match exactly
- Secrets are defined at correct level (repo/org/environment)
- Workflow has permission to access secrets

### Issue: Slow builds

**Solutions:**
- Enable caching
- Run tests in parallel
- Use smaller Docker base images
- Optimize dependency installation

## Additional Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Workflow Syntax](https://docs.github.com/en/actions/reference/workflow-syntax-for-github-actions)
- [Security Hardening](https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions)
- [Expo EAS Build](https://docs.expo.dev/build/introduction/)
- [Vercel CLI](https://vercel.com/docs/cli)

---

**Last Updated:** 2025-11-19  
**Maintained By:** SolPay DevOps Team
