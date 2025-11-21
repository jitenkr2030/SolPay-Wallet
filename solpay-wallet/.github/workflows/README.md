# GitHub Actions Workflows

Automated CI/CD pipelines for SolPay Wallet monorepo.

## 📋 Overview

This directory contains GitHub Actions workflows that automate:
- ✅ Testing and linting
- 🔒 Security scanning
- 🐋 Docker image building
- 🚀 Deployment to staging and production
- 📱 Mobile app builds and distribution
- 📦 Package publishing
- 🔔 Notifications and reporting

## 🗂️ Workflows

### Core Workflows

| Workflow | File | Triggers | Purpose |
|----------|------|----------|---------|
| **Backend API** | `backend-api.yml` | Push to main/develop | Test, build, deploy backend |
| **Web Frontend** | `web-frontend.yml` | Push to main/develop | Test, build, deploy web app |
| **Merchant Dashboard** | `merchant-dashboard.yml` | Push to main/develop | Test, build, deploy dashboard |
| **Mobile App** | `mobile.yml` | Push to main/develop | Test, build iOS/Android apps |

### Quality & Security

| Workflow | File | Triggers | Purpose |
|----------|------|----------|---------|
| **PR Checks** | `pr-checks.yml` | Pull requests | Quality gates for PRs |
| **Nightly Security** | `nightly-security.yml` | Daily at 2 AM UTC | Vulnerability scanning |

### Release & Publishing

| Workflow | File | Triggers | Purpose |
|----------|------|----------|---------|
| **Release** | `release.yml` | Tag push (v*.*.*) | Create releases, publish packages |

## 🚀 Quick Start

### For Developers

**Before creating a PR:**
```bash
# Run tests locally
npm test

# Check code quality
npm run lint

# Ensure build passes
npm run build
```

**Creating a PR:**
- Use conventional commit messages
- Fill out PR template completely
- Wait for all checks to pass
- Request reviews

### For Maintainers

**Merging to develop:**
- Triggers automatic deployment to staging
- Runs all test suites
- Performs security scans

**Merging to main:**
- Requires 2 approvals
- Deploys to production (with environment protection)
- Creates production builds

**Creating a release:**
```bash
# Tag with semantic version
git tag v1.0.0
git push origin v1.0.0

# Release workflow automatically:
# - Creates GitHub release
# - Publishes Docker images
# - Sends notifications
```

## 📊 Workflow Status

View workflow status:

```bash
# List recent runs
gh run list

# Watch specific workflow
gh run watch

# View logs
gh run view <run-id> --log
```

Or check the **Actions** tab in GitHub web UI.

## 🔑 Required Secrets

Essential secrets for workflows to function:

### Deployment
- `VERCEL_TOKEN` - Vercel API authentication
- `VERCEL_ORG_ID` - Vercel organization ID
- `VERCEL_PROJECT_ID` - Web frontend project
- `VERCEL_MERCHANT_PROJECT_ID` - Merchant dashboard project

### Mobile
- `EXPO_TOKEN` - Expo/EAS authentication

### Code Quality
- `SONAR_TOKEN` - SonarCloud analysis

### Publishing
- `NPM_TOKEN` - npm package publishing
- `SLACK_WEBHOOK` - Deployment notifications

**See [SECRETS_GUIDE.md](./SECRETS_GUIDE.md) for setup instructions.**

## 🌍 Environments

### Staging
- **URL**: https://staging.solpay.com
- **Branch**: `develop`
- **Auto-deploy**: Yes
- **Reviewers**: None

### Production
- **URL**: https://solpay.com
- **Branch**: `main`
- **Auto-deploy**: Yes (after approval)
- **Reviewers**: 2 required

## 📖 Documentation

Detailed guides:

- **[CI/CD Guide](./CI_CD_GUIDE.md)** - Complete CI/CD documentation
- **[Secrets Guide](./SECRETS_GUIDE.md)** - Secret configuration
- **[Deployment Guide](../DEPLOYMENT.md)** - Deployment procedures

## 🔧 Workflow Configuration

### Modifying Workflows

1. **Edit workflow file** in `.github/workflows/`
2. **Test locally** with [act](https://github.com/nektos/act):
   ```bash
   act pull_request
   ```
3. **Create PR** with changes
4. **Review workflow run** in PR checks

### Adding New Workflow

1. Create new `.yml` file in `.github/workflows/`
2. Define triggers and jobs
3. Add required secrets
4. Test and document

## 🐛 Troubleshooting

### Common Issues

**Workflow not triggering:**
- Check path filters match changed files
- Verify branch is correct
- Check workflow permissions

**Secret not available:**
- Verify secret name (case-sensitive)
- Check environment configuration
- Ensure workflow has permissions

**Build failing:**
- Check workflow logs
- Run tests locally
- Verify dependencies

**See detailed troubleshooting in [CI_CD_GUIDE.md](./CI_CD_GUIDE.md#troubleshooting)**

## 📈 Monitoring

### Build Times

Average workflow durations:
- Backend API: ~5 minutes
- Web Frontend: ~3 minutes
- Merchant Dashboard: ~3 minutes
- Mobile (iOS): ~15 minutes
- Mobile (Android): ~10 minutes

### Resource Usage

Monitor GitHub Actions minutes:
```bash
# Check usage
gh api /repos/:owner/:repo/actions/billing/usage
```

Free tier: 2,000 minutes/month

## 🎯 Best Practices

### Commit Messages

Follow conventional commits:
```
feat(backend): add invoice pagination
fix(web): resolve wallet connection issue
docs(mobile): update setup instructions
```

### Pull Requests

- Keep PRs small (<500 lines)
- Add descriptive titles
- Fill out PR template
- Link related issues
- Request appropriate reviewers

### Testing

- Write tests for new features
- Ensure >80% code coverage
- Test edge cases
- Include integration tests

## 🔒 Security

### Workflow Security

- Never log secrets
- Use `secrets.*` context
- Limit workflow permissions
- Review Dependabot PRs
- Keep actions updated

### Dependency Management

Dependabot automatically:
- Creates PRs for updates
- Checks for vulnerabilities
- Groups related updates
- Schedules weekly checks

## 📞 Support

For workflow issues:

1. **Check logs** in GitHub Actions UI
2. **Review documentation** in this directory
3. **Run locally** with act
4. **Contact DevOps** team

---

## Quick Reference

### Trigger Workflow Manually

```bash
gh workflow run <workflow-name>.yml
```

### Cancel Running Workflow

```bash
gh run cancel <run-id>
```

### Re-run Failed Jobs

```bash
gh run rerun <run-id> --failed
```

### Download Artifacts

```bash
gh run download <run-id>
```

---

**Maintained By:** SolPay DevOps Team  
**Last Updated:** 2025-11-19  
**Questions?** Create an issue or contact devops@solpay.com
