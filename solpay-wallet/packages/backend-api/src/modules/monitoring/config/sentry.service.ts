import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Sentry from '@sentry/node';
import { ProfilingIntegration } from '@sentry/profiling-node';

@Injectable()
export class SentryService implements OnModuleInit {
  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const dsn = this.configService.get<string>('SENTRY_DSN');
    const environment = this.configService.get<string>('NODE_ENV') || 'development';
    const release = this.configService.get<string>('SENTRY_RELEASE') || 'solpay@1.0.0';
    const enabled = this.configService.get<boolean>('SENTRY_ENABLED') !== false;

    if (!dsn || !enabled) {
      console.log('Sentry is disabled');
      return;
    }

    Sentry.init({
      dsn,
      environment,
      release,

      // Set tracesSampleRate to 1.0 to capture 100% of transactions for performance monitoring.
      // We recommend adjusting this value in production
      tracesSampleRate: environment === 'production' ? 0.1 : 1.0,

      // Set profilesSampleRate to capture profiles for 100% of transactions
      // This requires the @sentry/profiling-node package
      profilesSampleRate: environment === 'production' ? 0.1 : 1.0,

      // Enable profiling
      integrations: [
        new ProfilingIntegration(),
        new Sentry.Integrations.Http({ tracing: true }),
        new Sentry.Integrations.OnUncaughtException(),
        new Sentry.Integrations.OnUnhandledRejection(),
      ],

      // Ignore specific errors
      ignoreErrors: [
        // Ignore common client errors
        'NotFoundError',
        'ValidationError',
        'UnauthorizedError',
        'ForbiddenError',
        // Ignore network errors
        'NetworkError',
        'TimeoutError',
        // Ignore common JWT errors
        'JsonWebTokenError',
        'TokenExpiredError',
      ],

      // Before sending events, filter sensitive data
      beforeSend(event, hint) {
        // Don't send events in test environment
        if (environment === 'test') {
          return null;
        }

        // Filter out sensitive data from breadcrumbs
        if (event.breadcrumbs) {
          event.breadcrumbs = event.breadcrumbs.map((breadcrumb) => {
            if (breadcrumb.data) {
              breadcrumb.data = filterSensitiveData(breadcrumb.data);
            }
            return breadcrumb;
          });
        }

        // Filter out sensitive data from extra context
        if (event.extra) {
          event.extra = filterSensitiveData(event.extra);
        }

        return event;
      },

      // Before sending breadcrumbs
      beforeBreadcrumb(breadcrumb, hint) {
        // Filter out sensitive data from HTTP breadcrumbs
        if (breadcrumb.category === 'http') {
          if (breadcrumb.data?.url) {
            // Remove query parameters that might contain sensitive data
            try {
              const url = new URL(breadcrumb.data.url);
              url.searchParams.delete('token');
              url.searchParams.delete('apiKey');
              url.searchParams.delete('secret');
              breadcrumb.data.url = url.toString();
            } catch (e) {
              // Invalid URL, skip
            }
          }
        }

        return breadcrumb;
      },
    });

    console.log(`Sentry initialized in ${environment} environment`);
  }

  /**
   * Manually capture an exception
   */
  captureException(exception: any, context?: any) {
    if (context) {
      Sentry.setContext('additional', context);
    }
    Sentry.captureException(exception);
  }

  /**
   * Manually capture a message
   */
  captureMessage(message: string, level: Sentry.SeverityLevel = 'info') {
    Sentry.captureMessage(message, level);
  }

  /**
   * Add breadcrumb
   */
  addBreadcrumb(breadcrumb: Sentry.Breadcrumb) {
    Sentry.addBreadcrumb(breadcrumb);
  }

  /**
   * Set user context
   */
  setUser(user: { id: string; email?: string; username?: string }) {
    Sentry.setUser(user);
  }

  /**
   * Clear user context
   */
  clearUser() {
    Sentry.setUser(null);
  }

  /**
   * Set custom tag
   */
  setTag(key: string, value: string) {
    Sentry.setTag(key, value);
  }

  /**
   * Set custom context
   */
  setContext(name: string, context: any) {
    Sentry.setContext(name, context);
  }
}

/**
 * Filter sensitive data from objects
 */
function filterSensitiveData(data: any): any {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const sensitiveKeys = [
    'password',
    'token',
    'secret',
    'apiKey',
    'privateKey',
    'mnemonic',
    'seedPhrase',
    'authorization',
    'cookie',
    'x-api-key',
    'x-auth-token',
  ];

  const filtered: any = Array.isArray(data) ? [] : {};

  for (const key in data) {
    const lowerKey = key.toLowerCase();
    if (sensitiveKeys.some((sk) => lowerKey.includes(sk))) {
      filtered[key] = '[REDACTED]';
    } else if (typeof data[key] === 'object') {
      filtered[key] = filterSensitiveData(data[key]);
    } else {
      filtered[key] = data[key];
    }
  }

  return filtered;
}
