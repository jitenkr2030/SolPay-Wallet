import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';

// Feature modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { WalletsModule } from './modules/wallets/wallets.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { MerchantsModule } from './modules/merchants/merchants.module';
import { SwapsModule } from './modules/swaps/swaps.module';
import { FiatModule } from './modules/fiat/fiat.module';
import { WebSocketsModule } from './modules/websockets/websockets.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';

// Interceptors
import { HttpMetricsInterceptor } from './modules/monitoring/metrics/http-metrics.interceptor';
import { SentryInterceptor } from './modules/monitoring/config/sentry.interceptor';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Event Emitter (for WebSocket and monitoring events)
    EventEmitterModule.forRoot(),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: configService.get('NODE_ENV') !== 'production',
        logging: configService.get('NODE_ENV') === 'development',
      }),
    }),

    // Monitoring (must be imported before other modules to track all requests)
    MonitoringModule,

    // Feature modules
    AuthModule,
    UsersModule,
    WalletsModule,
    TransactionsModule,
    InvoicesModule,
    MerchantsModule,
    SwapsModule,
    FiatModule,
    WebSocketsModule,
  ],
  providers: [
    // Global HTTP metrics interceptor
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpMetricsInterceptor,
    },
    // Global Sentry error tracking interceptor
    {
      provide: APP_INTERCEPTOR,
      useClass: SentryInterceptor,
    },
  ],
})
export class AppModule {}
