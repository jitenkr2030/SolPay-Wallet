import { Controller, Get, Header } from '@nestjs/common';
import {
  HealthCheckService,
  HealthCheck,
  TypeOrmHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from '@nestjs/terminus';
import { PrometheusService } from '../metrics/prometheus.service';
import { Public } from '../../auth/decorators/public.decorator';

@Controller()
export class HealthController {
  constructor(
    private readonly healthCheckService: HealthCheckService,
    private readonly typeOrmHealthIndicator: TypeOrmHealthIndicator,
    private readonly memoryHealthIndicator: MemoryHealthIndicator,
    private readonly diskHealthIndicator: DiskHealthIndicator,
    private readonly prometheusService: PrometheusService,
  ) {}

  /**
   * Prometheus metrics endpoint
   * GET /metrics
   */
  @Get('metrics')
  @Public()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  async getMetrics(): Promise<string> {
    return this.prometheusService.getMetrics();
  }

  /**
   * Prometheus metrics endpoint (JSON format)
   * GET /metrics/json
   */
  @Get('metrics/json')
  @Public()
  async getMetricsJSON() {
    return this.prometheusService.getMetricsJSON();
  }

  /**
   * Basic health check endpoint
   * GET /health
   */
  @Get('health')
  @Public()
  @HealthCheck()
  async healthCheck() {
    return this.healthCheckService.check([
      // Check database connection
      () => this.typeOrmHealthIndicator.pingCheck('database'),
      
      // Check memory usage (heap should not exceed 512MB)
      () => this.memoryHealthIndicator.checkHeap('memory_heap', 512 * 1024 * 1024),
      
      // Check RSS memory (should not exceed 1GB)
      () => this.memoryHealthIndicator.checkRSS('memory_rss', 1024 * 1024 * 1024),
      
      // Check disk storage (should have at least 50% free space)
      () => this.diskHealthIndicator.checkStorage('disk', {
        path: '/',
        thresholdPercent: 0.5,
      }),
    ]);
  }

  /**
   * Liveness probe - is the application running?
   * GET /health/live
   */
  @Get('health/live')
  @Public()
  async livenessCheck() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }

  /**
   * Readiness probe - is the application ready to accept traffic?
   * GET /health/ready
   */
  @Get('health/ready')
  @Public()
  @HealthCheck()
  async readinessCheck() {
    return this.healthCheckService.check([
      // Only check critical dependencies
      () => this.typeOrmHealthIndicator.pingCheck('database'),
    ]);
  }

  /**
   * Startup probe - has the application started successfully?
   * GET /health/startup
   */
  @Get('health/startup')
  @Public()
  @HealthCheck()
  async startupCheck() {
    return this.healthCheckService.check([
      () => this.typeOrmHealthIndicator.pingCheck('database'),
      () => this.memoryHealthIndicator.checkHeap('memory_heap', 512 * 1024 * 1024),
    ]);
  }

  /**
   * Application info endpoint
   * GET /health/info
   */
  @Get('health/info')
  @Public()
  async getInfo() {
    return {
      name: 'SolPay Backend API',
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      uptime: process.uptime(),
      memory: {
        heapUsed: process.memoryUsage().heapUsed,
        heapTotal: process.memoryUsage().heapTotal,
        rss: process.memoryUsage().rss,
        external: process.memoryUsage().external,
      },
      timestamp: new Date().toISOString(),
    };
  }
}
