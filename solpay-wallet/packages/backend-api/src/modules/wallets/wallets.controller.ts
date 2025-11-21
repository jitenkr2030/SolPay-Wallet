import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { WalletsService } from './wallets.service';
import { CreateWalletDto, UpdateWalletDto, SyncWalletDto, TransferDto } from './dto/wallet.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { User, UserRole } from '../users/user.entity';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('wallets')
@Controller('wallets')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new wallet' })
  @ApiResponse({ status: 201, description: 'Wallet created successfully' })
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('id') userId: string,
    @Body() createWalletDto: CreateWalletDto,
  ) {
    return this.walletsService.create(userId, createWalletDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all wallets for current user' })
  async findAll(@CurrentUser('id') userId: string) {
    return this.walletsService.findByUserId(userId);
  }

  @Get('primary')
  @ApiOperation({ summary: 'Get primary wallet' })
  async findPrimary(@CurrentUser('id') userId: string) {
    return this.walletsService.findPrimaryWallet(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get wallet by ID' })
  async findOne(@Param('id') id: string) {
    return this.walletsService.findById(id);
  }

  @Get(':id/balance')
  @ApiOperation({ summary: 'Get wallet balance' })
  async getBalance(
    @Param('id') id: string,
    @Query('mint') mint?: string,
  ) {
    return this.walletsService.getBalance(id, mint);
  }

  @Post(':id/sync')
  @ApiOperation({ summary: 'Sync wallet balances and tokens' })
  async syncBalances(
    @Param('id') id: string,
    @Body() syncWalletDto: SyncWalletDto,
  ) {
    return this.walletsService.syncBalances(id, syncWalletDto);
  }

  @Post(':id/transfer')
  @ApiOperation({ summary: 'Transfer tokens from wallet' })
  async transfer(
    @Param('id') id: string,
    @Body() transferDto: TransferDto,
  ) {
    // Note: In production, this would require additional authentication
    // For custodial wallets, the backend holds the keys
    // For non-custodial, the frontend signs and sends the transaction
    return { message: 'Transfer initiated', dto: transferDto };
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Get transaction history for wallet' })
  async getHistory(
    @Param('id') id: string,
    @Query('limit') limit: number = 20,
  ) {
    const wallet = await this.walletsService.findById(id);
    return this.walletsService.getTransactionHistory(wallet.address, limit);
  }

  @Get('address/:address')
  @ApiOperation({ summary: 'Get wallet by address' })
  async findByAddress(@Param('address') address: string) {
    return this.walletsService.findByAddress(address);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update wallet' })
  async update(
    @Param('id') id: string,
    @Body() updateWalletDto: UpdateWalletDto,
  ) {
    return this.walletsService.update(id, updateWalletDto);
  }

  @Put(':id/freeze')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Freeze wallet (Admin only)' })
  async freeze(@Param('id') id: string) {
    return this.walletsService.freeze(id);
  }

  @Put(':id/unfreeze')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Unfreeze wallet (Admin only)' })
  async unfreeze(@Param('id') id: string) {
    return this.walletsService.unfreeze(id);
  }

  @Put(':id/close')
  @ApiOperation({ summary: 'Close wallet' })
  async close(@Param('id') id: string) {
    return this.walletsService.close(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete wallet' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('id') id: string) {
    return this.walletsService.delete(id);
  }

  // Public endpoints (no auth required)
  @Get('public/balances/:pubkey')
  @ApiOperation({ summary: 'Get public wallet balances' })
  async getPublicBalances(@Param('pubkey') pubkey: string) {
    // This would call Solana RPC directly for public data
    return { message: 'Public balance lookup', pubkey };
  }

  @Get('public/transaction/:signature')
  @ApiOperation({ summary: 'Get transaction details' })
  async getTransaction(@Param('signature') signature: string) {
    return this.walletsService.getTransaction(signature);
  }
}
