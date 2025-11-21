import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { FiatController } from './fiat.controller';
import { FiatService } from './fiat.service';
import { FiatTransaction } from './entities/fiat-transaction.entity';
import { StripeProvider } from './providers/stripe.provider';
import { RampProvider } from './providers/ramp.provider';
import { MoonPayProvider } from './providers/moonpay.provider';

@Module({
  imports: [
    TypeOrmModule.forFeature([FiatTransaction]),
    ConfigModule,
  ],
  controllers: [FiatController],
  providers: [
    FiatService,
    StripeProvider,
    RampProvider,
    MoonPayProvider,
  ],
  exports: [FiatService],
})
export class FiatModule {}
