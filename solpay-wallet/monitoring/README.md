# SolPay Monitoring Stack

Complete production monitoring solution for SolPay Backend API with Prometheus, Grafana, Sentry, and AlertManager.

## 📊 Overview

This monitoring stack provides:

- **Metrics Collection**: Prometheus scrapes custom application metrics
- **Visualization**: Grafana dashboards for real-time insights
- **Error Tracking**: Sentry for exception monitoring and performance profiling
- **Alerting**: AlertManager for intelligent alert routing
- **System Metrics**: Node Exporter, PostgreSQL Exporter, Redis Exporter

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose installed
- SolPay Backend API running (or will be started with monitoring stack)

### Start Monitoring Stack

```bash
# Start all monitoring services
docker-compose -f docker-compose.monitoring.yml up -d

# View logs
docker-compose -f docker-compose.monitoring.yml logs -f

# Stop services
docker-compose -f docker-compose.monitoring.yml down
```

### Access Dashboards

- **Grafana**: http://localhost:3030 (admin/admin)
- **Prometheus**: http://localhost:9090
- **AlertManager**: http://localhost:9093

## 📈 Available Dashboards

### 1. API Overview Dashboard
- Request rate and error rate
- Response time percentiles (p50, p95, p99)
- Active WebSocket connections
- Memory and CPU usage
- Top endpoints by request count

### 2. Fiat Transactions Dashboard
- Transaction rate by provider (Stripe, Ramp, MoonPay)
- Success rates by provider
- Provider API latency
- Transaction volume by currency
- Provider availability status
- On-ramp vs off-ramp comparison

### 3. WebSocket Monitoring Dashboard
- Active WebSocket connections
- Connection/disconnection rates
- Message throughput (sent/received)
- Message processing duration
- Auth failures
- Room subscription distribution
- Solana transaction monitoring stats

### 4. Blockchain & Invoices Dashboard
- Solana transaction confirmation rate
- RPC latency by method
- Invoice creation vs payment rate
- Invoice payment success rate
- Payment duration distribution
- Wallet activity metrics
- Top merchants by invoice volume

## 🎯 Custom Metrics

The backend API exposes the following custom metric families:

### HTTP Metrics
- `solpay_http_requests_total` - Total HTTP requests
- `solpay_http_request_duration_seconds` - HTTP request duration histogram
- `solpay_http_request_errors_total` - Total HTTP errors

### Fiat Transaction Metrics
- `solpay_fiat_transactions_total` - Total fiat transactions
- `solpay_fiat_transactions_success_total` - Successful fiat transactions
- `solpay_fiat_transactions_failure_total` - Failed fiat transactions
- `solpay_fiat_transaction_duration_seconds` - Transaction duration histogram
- `solpay_fiat_provider_latency_seconds` - Provider API latency
- `solpay_fiat_provider_availability` - Provider availability (0 or 1)
- `solpay_fiat_transaction_amount` - Transaction amounts

### WebSocket Metrics
- `solpay_ws_active_connections` - Active WebSocket connections
- `solpay_ws_connections_total` - Total WebSocket connections
- `solpay_ws_messages_sent_total` - Messages sent
- `solpay_ws_messages_received_total` - Messages received
- `solpay_ws_message_duration_seconds` - Message processing duration
- `solpay_ws_subscriptions` - Active subscriptions
- `solpay_ws_auth_failures_total` - Authentication failures

### Invoice Metrics
- `solpay_invoices_created_total` - Invoices created
- `solpay_invoices_paid_total` - Invoices paid
- `solpay_invoices_expired_total` - Invoices expired
- `solpay_invoices_payment_duration_seconds` - Payment duration

### Solana/Blockchain Metrics
- `solpay_solana_signatures_monitored` - Signatures being monitored
- `solpay_solana_transactions_confirmed_total` - Confirmed transactions
- `solpay_solana_transactions_failed_total` - Failed transactions
- `solpay_solana_rpc_latency_seconds` - RPC call latency

### System Metrics
- `solpay_database_query_duration_seconds` - Database query duration
- `solpay_redis_operation_duration_seconds` - Redis operation duration
- `solpay_cache_hit_rate` - Cache hit rate percentage

## 🔔 Alert Rules

### Critical Alerts
- **HighErrorRate**: Error rate > 5% for 5 minutes
- **FiatTransactionFailureRateHigh**: Fiat failure rate > 10% for 10 minutes
- **FiatProviderDown**: Provider unavailable for 5 minutes

### Warning Alerts
- **HighResponseTime**: p95 response time > 2s for 5 minutes
- **HighMemoryUsage**: Memory > 1GB for 5 minutes
- **HighCPUUsage**: CPU > 80% for 5 minutes
- **FiatProviderHighLatency**: Provider latency > 10s (p95)
- **WebSocketConnectionSpike**: 2x increase in 1 hour
- **SolanaTransactionFailureRateHigh**: Failure rate > 5%

### Info Alerts
- **HighInvoiceExpirationRate**: >30% invoices expire
- **LowInvoicePaymentRate**: <50% invoices paid
- **SlowInvoicePaymentTime**: p95 payment time > 30 minutes

## 🔧 Configuration

### Prometheus Configuration

Edit `monitoring/prometheus/prometheus.yml` to:
- Adjust scrape intervals
- Add new scrape targets
- Configure external labels

### Alert Configuration

Edit `monitoring/alerting/alerts.yml` to:
- Modify alert thresholds
- Add new alert rules
- Adjust alert durations

### AlertManager Configuration

Edit `monitoring/alertmanager/alertmanager.yml` to:
- Configure Slack notifications
- Set up email alerts
- Add PagerDuty integration
- Customize routing rules

**Example Slack Integration:**
```yaml
receivers:
  - name: 'critical-alerts'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
        channel: '#solpay-alerts'
        title: 'Critical Alert: {{ .GroupLabels.alertname }}'
        text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'
```

## 🐛 Sentry Configuration

### Environment Variables

Add to your `.env` file:

```bash
SENTRY_DSN=https://your-key@sentry.io/project-id
SENTRY_ENABLED=true
SENTRY_RELEASE=solpay@1.0.0
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1  # 10% of transactions
SENTRY_PROFILES_SAMPLE_RATE=0.1  # 10% profiling
```

### Features
- Automatic exception capturing
- Request context in error reports
- User context tracking
- Performance monitoring
- Profiling
- Source maps support
- Breadcrumbs
- Sensitive data filtering

## 📊 Health Check Endpoints

The backend API exposes several health check endpoints:

- `GET /health` - Overall health check (database, memory, disk)
- `GET /health/live` - Liveness probe (is app running?)
- `GET /health/ready` - Readiness probe (ready for traffic?)
- `GET /health/startup` - Startup probe (has app started?)
- `GET /health/info` - Application information
- `GET /metrics` - Prometheus metrics (text format)
- `GET /metrics/json` - Prometheus metrics (JSON format)

## 🔍 Querying Metrics

### Prometheus Query Examples

**Request rate:**
```promql
sum(rate(solpay_http_requests_total[5m]))
```

**Error rate percentage:**
```promql
sum(rate(solpay_http_request_errors_total[5m])) 
/ 
sum(rate(solpay_http_requests_total[5m])) * 100
```

**p95 response time:**
```promql
histogram_quantile(0.95, 
  sum(rate(solpay_http_request_duration_seconds_bucket[5m])) by (le, route)
)
```

**Fiat provider availability:**
```promql
solpay_fiat_provider_availability
```

**Active WebSocket connections:**
```promql
sum(solpay_ws_active_connections)
```

## 📦 Production Deployment

### Recommended Settings

**Prometheus:**
- Data retention: 30 days minimum
- Storage: 50GB+ SSD
- Memory: 4GB+ RAM

**Grafana:**
- Enable authentication
- Configure SMTP for email alerts
- Set up user roles and permissions
- Enable HTTPS

**AlertManager:**
- Configure multiple notification channels
- Set up escalation policies
- Test alert routing regularly

### Security Considerations

1. **Change default passwords** in Grafana
2. **Enable HTTPS** for all dashboards
3. **Restrict network access** to monitoring services
4. **Rotate Sentry DSN** if compromised
5. **Sanitize sensitive data** in metrics labels
6. **Enable authentication** on Prometheus if exposed

### Scaling

For high-traffic deployments:
- Use remote storage for Prometheus (Thanos, Cortex)
- Deploy multiple Prometheus instances
- Use Grafana clustering
- Implement metric sharding

## 🛠️ Troubleshooting

### Metrics not appearing in Grafana
1. Check Prometheus targets: http://localhost:9090/targets
2. Verify backend API is running and accessible
3. Check Prometheus logs: `docker logs solpay-prometheus`

### Alerts not firing
1. Verify alert rules in Prometheus: http://localhost:9090/alerts
2. Check AlertManager status: http://localhost:9093
3. Review AlertManager configuration

### High memory usage
1. Reduce Prometheus retention period
2. Decrease scrape frequency
3. Use metric relabeling to drop unnecessary metrics

### Sentry errors not appearing
1. Verify SENTRY_DSN is correct
2. Check SENTRY_ENABLED=true
3. Review application logs for Sentry initialization

## 📚 Additional Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Sentry Documentation](https://docs.sentry.io/)
- [PromQL Tutorial](https://prometheus.io/docs/prometheus/latest/querying/basics/)

## 🤝 Contributing

To add new metrics:

1. Define metric in `PrometheusService`
2. Emit metric in relevant service/controller
3. Create/update Grafana dashboard
4. Add alert rules if needed
5. Update this README

## 📝 License

Part of SolPay Wallet project.
