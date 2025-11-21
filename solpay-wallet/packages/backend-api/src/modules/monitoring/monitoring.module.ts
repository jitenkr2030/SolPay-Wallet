import { Module, Global } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { PrometheusService } from './metrics/prometheus.service';
import { HttpMetricsInterceptor } from './metrics/http-metrics.interceptor';
import { HealthController } from './health/health.controller';
import { SentryService } from './config/sentry.service';
import { SentryInterceptor } from './config/sentry.interceptor';

@Global()
@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [
    PrometheusService,
    HttpMetricsInterceptor,
    SentryService,
    SentryInterceptor,
  ],
  exports: [
    PrometheusService,
    HttpMetricsInterceptor,
    SentryService,
    SentryInterceptor,
  ],
})
export class MonitoringModule {}
