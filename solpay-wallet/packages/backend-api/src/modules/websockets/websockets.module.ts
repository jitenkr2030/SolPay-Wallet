import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { WebSocketGateway } from './websocket.gateway';
import { TransactionMonitorService } from './transaction-monitor.service';

@Module({
  imports: [
    ConfigModule,
    EventEmitterModule.forRoot(),
  ],
  providers: [
    WebSocketGateway,
    TransactionMonitorService,
  ],
  exports: [
    TransactionMonitorService,
    WebSocketGateway,
  ],
})
export class WebSocketsModule {}
