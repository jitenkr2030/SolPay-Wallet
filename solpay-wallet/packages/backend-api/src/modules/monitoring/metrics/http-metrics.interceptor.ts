import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { PrometheusService } from './prometheus.service';

@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
  constructor(private readonly prometheusService: PrometheusService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    const method = request.method;
    const route = request.route?.path || request.url;
    const startTime = Date.now();

    return next.handle().pipe(
      tap(() => {
        const duration = (Date.now() - startTime) / 1000;
        const statusCode = response.statusCode;

        // Record metrics
        this.prometheusService.httpRequestDuration
          .labels(method, route, statusCode.toString())
          .observe(duration);

        this.prometheusService.httpRequestTotal
          .labels(method, route, statusCode.toString())
          .inc();
      }),
      catchError((error) => {
        const duration = (Date.now() - startTime) / 1000;
        const statusCode = error.status || 500;
        const errorType = error.name || 'UnknownError';

        // Record error metrics
        this.prometheusService.httpRequestDuration
          .labels(method, route, statusCode.toString())
          .observe(duration);

        this.prometheusService.httpRequestTotal
          .labels(method, route, statusCode.toString())
          .inc();

        this.prometheusService.httpRequestErrors
          .labels(method, route, errorType)
          .inc();

        return throwError(() => error);
      }),
    );
  }
}
