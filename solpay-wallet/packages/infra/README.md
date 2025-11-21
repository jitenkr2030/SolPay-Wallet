# Infrastructure as Code

This directory contains infrastructure configurations for deploying the SolPay wallet system.

## Terraform

The `terraform/` directory contains AWS infrastructure definitions:

- VPC and networking
- ECS/Fargate for containerized services
- RDS PostgreSQL
- ElastiCache Redis
- Application Load Balancer
- CloudWatch monitoring

## Usage

```bash
cd terraform
terraform init
terraform plan
terraform apply
```

## Environment Variables

Create a `terraform.tfvars` file with your configuration:

```hcl
aws_region        = "us-east-1"
environment       = "production"
domain_name       = "solpay.app"
rpc_provider_url  = "https://your-rpc-endpoint.com"
```
