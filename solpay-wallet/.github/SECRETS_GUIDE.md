# GitHub Secrets Configuration

Complete guide for configuring GitHub repository secrets for CI/CD pipelines.

## Overview

This document provides step-by-step instructions for setting up all required secrets in your GitHub repository.

## Access Secrets Settings

1. Navigate to your repository on GitHub
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret** to add each secret

## Required Secrets by Category

### 1. Container Registry

**GITHUB_TOKEN** *(Automatically provided)*
- Used for: Pushing Docker images to GitHub Container Registry
- No configuration needed - automatically available in workflows

### 2. Vercel Deployment

**VERCEL_TOKEN**
- **Purpose**: Authenticate with Vercel API
- **How to get**:
  1. Go to https://vercel.com/account/tokens
  2. Create new token with full access
  3. Copy the token
- **Add to GitHub**:
  ```
  Name: VERCEL_TOKEN
  Value: <your-vercel-token>
  ```

**VERCEL_ORG_ID**
- **Purpose**: Identify your Vercel organization
- **How to get**:
  1. Go to https://vercel.com/account
  2. Copy your Organization ID from settings
- **Add to GitHub**:
  ```
  Name: VERCEL_ORG_ID
  Value: <your-org-id>
  ```

**VERCEL_PROJECT_ID** (Web Frontend)
- **Purpose**: Identify web frontend project
- **How to get**:
  1. Go to your Vercel project settings
  2. Find Project ID in project settings
- **Add to GitHub**:
  ```
  Name: VERCEL_PROJECT_ID
  Value: <web-frontend-project-id>
  ```

**VERCEL_MERCHANT_PROJECT_ID** (Merchant Dashboard)
- **Purpose**: Identify merchant dashboard project
- **How to get**: Same as above, for merchant dashboard project
- **Add to GitHub**:
  ```
  Name: VERCEL_MERCHANT_PROJECT_ID
  Value: <merchant-dashboard-project-id>
  ```

**VERCEL_MERCHANT_TOKEN** (Optional)
- **Purpose**: Separate token for merchant dashboard (if using different Vercel account)
- **How to get**: Same process as VERCEL_TOKEN
- **Note**: Can use same token as VERCEL_TOKEN if same account

### 3. Mobile App Deployment (Expo)

**EXPO_TOKEN**
- **Purpose**: Authenticate with Expo/EAS services
- **How to get**:
  ```bash
  # Login to Expo
  expo login
  
  # Generate token
  expo whoami --token
  ```
- **Add to GitHub**:
  ```
  Name: EXPO_TOKEN
  Value: <your-expo-token>
  ```

**App Store Credentials** (via EAS)
- **Purpose**: Submit to Apple App Store
- **Configure via EAS**:
  ```bash
  eas credentials -p ios
  ```
- These are stored in EAS, not GitHub secrets

**Play Store Credentials** (via EAS)
- **Purpose**: Submit to Google Play Store
- **Configure via EAS**:
  ```bash
  eas credentials -p android
  ```
- Service account JSON uploaded to EAS

### 4. Code Quality & Security

**SONAR_TOKEN**
- **Purpose**: SonarCloud code analysis
- **How to get**:
  1. Go to https://sonarcloud.io/
  2. Create account or login
  3. Go to My Account → Security
  4. Generate new token
- **Add to GitHub**:
  ```
  Name: SONAR_TOKEN
  Value: <your-sonar-token>
  ```

### 5. Package Publishing

**NPM_TOKEN**
- **Purpose**: Publish packages to npm registry
- **How to get**:
  1. Go to https://www.npmjs.com/
  2. Login to your account
  3. Go to Access Tokens
  4. Generate new token (Automation type)
- **Add to GitHub**:
  ```
  Name: NPM_TOKEN
  Value: <your-npm-token>
  ```

### 6. Notifications

**SLACK_WEBHOOK**
- **Purpose**: Send deployment notifications to Slack
- **How to get**:
  1. Go to https://api.slack.com/apps
  2. Create new app or use existing
  3. Enable Incoming Webhooks
  4. Add webhook to workspace
  5. Copy webhook URL
- **Add to GitHub**:
  ```
  Name: SLACK_WEBHOOK
  Value: https://hooks.slack.com/services/T.../B.../...
  ```

### 7. Environment-Specific Secrets

For production deployments, you may need:

**Database URLs, API Keys, etc.**
- These should be configured in deployment platform (Vercel, AWS, etc.)
- Not in GitHub secrets
- Use environment variables in deployment platform

## Environment Secrets

For protected environments (staging, production):

1. Go to **Settings** → **Environments**
2. Click environment name or **New environment**
3. Add environment-specific secrets

**Production Environment:**
```
Name: production
Required reviewers: 2
Deployment branches: main only
Secrets:
  - DATABASE_URL
  - JWT_SECRET
  - REDIS_URL
```

**Staging Environment:**
```
Name: staging
Required reviewers: 0
Deployment branches: develop only
Secrets:
  - DATABASE_URL_STAGING
  - JWT_SECRET_STAGING
```

## Verification Checklist

Use this checklist to verify all secrets are configured:

### Core Secrets
- [ ] GITHUB_TOKEN (automatic)

### Deployment Secrets
- [ ] VERCEL_TOKEN
- [ ] VERCEL_ORG_ID
- [ ] VERCEL_PROJECT_ID
- [ ] VERCEL_MERCHANT_PROJECT_ID

### Mobile Deployment
- [ ] EXPO_TOKEN
- [ ] iOS credentials configured in EAS
- [ ] Android credentials configured in EAS

### Code Quality
- [ ] SONAR_TOKEN

### Publishing
- [ ] NPM_TOKEN (if publishing packages)

### Notifications
- [ ] SLACK_WEBHOOK (optional)

## Testing Secrets

Test secrets are configured correctly:

### 1. Dry Run Workflow

Create a test workflow to verify secrets:

```yaml
name: Test Secrets
on: workflow_dispatch

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Check Vercel Token
        run: |
          if [ -z "${{ secrets.VERCEL_TOKEN }}" ]; then
            echo "❌ VERCEL_TOKEN not set"
            exit 1
          fi
          echo "✅ VERCEL_TOKEN is set"
      
      - name: Check Expo Token
        run: |
          if [ -z "${{ secrets.EXPO_TOKEN }}" ]; then
            echo "❌ EXPO_TOKEN not set"
            exit 1
          fi
          echo "✅ EXPO_TOKEN is set"
```

### 2. Manual Workflow Dispatch

```bash
# Trigger test workflow
gh workflow run test-secrets.yml
```

### 3. Verify Environment Access

```bash
# Check if workflow can access secrets
gh secret list

# View environment secrets
gh api repos/:owner/:repo/environments/production/secrets
```

## Security Best Practices

### 1. Rotate Secrets Regularly

Schedule secret rotation:
- **API Tokens**: Every 90 days
- **Deployment Keys**: Every 180 days
- **Webhook URLs**: Only when compromised

### 2. Principle of Least Privilege

- Grant minimum required permissions
- Use separate tokens for different purposes
- Limit token scope when possible

### 3. Audit Secret Usage

Monitor secret access:

```bash
# View workflow runs using secrets
gh run list

# Check for unauthorized access
gh api /repos/:owner/:repo/actions/secrets/audit
```

### 4. Never Log Secrets

Workflows automatically mask secrets in logs, but ensure:

```yaml
# ❌ BAD - Don't do this
- run: echo "Token is ${{ secrets.API_TOKEN }}"

# ✅ GOOD
- run: |
    if [ -n "${{ secrets.API_TOKEN }}" ]; then
      echo "Token is configured"
    fi
```

## Troubleshooting

### Secret Not Available in Workflow

**Possible causes:**
1. Secret name misspelled (case-sensitive)
2. Secret not set for this environment
3. Workflow doesn't have permission

**Solution:**
```bash
# Verify secret exists
gh secret list

# Check spelling in workflow
# Verify environment configuration
```

### Vercel Deployment Fails

**Check:**
1. Token has correct permissions
2. Project ID is correct
3. Organization ID matches

**Debug:**
```bash
# Test Vercel CLI locally
vercel whoami --token <YOUR_TOKEN>
vercel projects ls --token <YOUR_TOKEN>
```

### Expo Build Fails

**Check:**
1. EXPO_TOKEN is valid
2. Account has access to project
3. Credentials configured in EAS

**Debug:**
```bash
# Test token
expo whoami --token <YOUR_TOKEN>

# Check credentials
eas credentials -p ios
eas credentials -p android
```

## Updating Secrets

### Update Existing Secret

1. Go to repository Settings → Secrets
2. Click **Update** next to secret name
3. Enter new value
4. Click **Update secret**

### Or use GitHub CLI:

```bash
# Update secret
gh secret set SECRET_NAME < secret-value.txt

# Update from environment variable
echo $NEW_SECRET | gh secret set SECRET_NAME
```

### Bulk Update

Create script to update multiple secrets:

```bash
#!/bin/bash
# update-secrets.sh

gh secret set VERCEL_TOKEN < .secrets/vercel-token.txt
gh secret set EXPO_TOKEN < .secrets/expo-token.txt
gh secret set SONAR_TOKEN < .secrets/sonar-token.txt

echo "✅ All secrets updated"
```

## Emergency Procedures

### Compromised Secret

If a secret is compromised:

1. **Immediately revoke** in source service
2. **Generate new** secret
3. **Update GitHub** secret
4. **Re-run failed** workflows
5. **Audit access** logs
6. **Document incident**

### Batch Revocation

```bash
# Delete secret
gh secret delete SECRET_NAME

# Recreate
gh secret set SECRET_NAME < new-value.txt
```

## Support

For issues with secret configuration:

1. Check this guide first
2. Verify with test workflow
3. Check workflow logs
4. Contact DevOps team

---

**Last Updated:** 2025-11-19  
**Maintained By:** SolPay DevOps Team  
**Contact:** devops@solpay.com
