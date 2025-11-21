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
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto, GetTransactionsQueryDto } from './dto/transaction.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { UserRole } from '../users/user.entity';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('transactions')
@Controller('transactions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @ApiOperation({ summary: 'Record a new transaction' })
  @ApiResponse({ status: 201, description: 'Transaction recorded successfully' })
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('id') userId: string,
    @Body() createTransactionDto: CreateTransactionDto,
  ) {
    // In production, walletId would be validated to belong to the user
    const walletId = createTransactionDto['walletId'] || 'default';
    return this.transactionsService.create(userId, walletId, createTransactionDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all transactions for current user' })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetTransactionsQueryDto,
  ) {
    return this.transactionsService.findByUserId(userId, query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get transaction statistics' })
  async getStats(@CurrentUser('id') userId: string) {
    return this.transactionsService.getStats(userId);
  }

  @Get('recent')
  @ApiOperation({ summary: 'Get recent transactions' })
  async getRecent(
    @CurrentUser('id') userId: string,
    @Query('limit') limit: number = 5,
  ) {
    return this.transactionsService.getRecentTransactions(userId, limit);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search transactions' })
  async search(
    @CurrentUser('id') userId: string,
    @Query('q') searchTerm: string,
  ) {
    return this.transactionsService.searchTransactions(userId, searchTerm);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export transactions' })
  async export(@CurrentUser('id') userId: string) {
    return this.transactionsService.exportTransactions(userId);
  }

  @Get('date-range')
  @ApiOperation({ summary: 'Get transactions by date range' })
  async getByDateRange(
    @CurrentUser('id') userId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.transactionsService.getTransactionsByDateRange(
      userId,
      new Date(startDate),
      new Date(endDate),
    );
  }

  @Get('wallet/:walletId')
  @ApiOperation({ summary: 'Get transactions for specific wallet' })
  async findByWallet(
    @Param('walletId') walletId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.transactionsService.findByWalletId(walletId, page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get transaction by ID' })
  async findOne(@Param('id') id: string) {
    return this.transactionsService.findById(id);
  }

  @Get('signature/:signature')
  @ApiOperation({ summary: 'Get transaction by signature' })
  async findBySignature(@Param('signature') signature: string) {
    return this.transactionsService.findBySignature(signature);
  }

  @Put(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update transaction status (Admin only)' })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('errorMessage') errorMessage?: string,
  ) {
    return this.transactionsService.updateStatus(id, status as any, errorMessage);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete transaction (Admin only)' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('id') id: string) {
    return this.transactionsService.delete(id);
  }
}
