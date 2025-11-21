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
import { MerchantsService } from './merchants.service';
import {
  CreateMerchantDto,
  UpdateMerchantDto,
  UpdateVerificationDto,
  ConfigureWebhookDto,
  ConfigureSettlementDto,
} from './dto/merchant.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { UserRole } from '../users/user.entity';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('merchants')
@Controller('merchants')
export class MerchantsController {
  constructor(private readonly merchantsService: MerchantsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register as merchant' })
  @ApiResponse({ status: 201, description: 'Merchant registered successfully' })
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('id') userId: string,
    @Body() createMerchantDto: CreateMerchantDto,
  ) {
    return this.merchantsService.create(userId, createMerchantDto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current merchant profile' })
  async getMe(@CurrentUser('id') userId: string) {
    return this.merchantsService.findByUserId(userId);
  }

  @Get('me/dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get merchant dashboard statistics' })
  async getDashboard(@CurrentUser('merchantId') merchantId: string) {
    return this.merchantsService.getDashboardStats(merchantId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get merchant by ID' })
  async findOne(@Param('id') id: string) {
    return this.merchantsService.findById(id);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all merchants (Admin only)' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.merchantsService.findAll(page, limit);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update merchant profile' })
  async updateMe(
    @CurrentUser('merchantId') merchantId: string,
    @Body() updateMerchantDto: UpdateMerchantDto,
  ) {
    return this.merchantsService.update(merchantId, updateMerchantDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update merchant (Admin only)' })
  async update(
    @Param('id') id: string,
    @Body() updateMerchantDto: UpdateMerchantDto,
  ) {
    return this.merchantsService.update(id, updateMerchantDto);
  }

  @Put(':id/verification')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update merchant verification status (Admin only)' })
  async updateVerification(
    @Param('id') id: string,
    @Body() updateVerificationDto: UpdateVerificationDto,
  ) {
    return this.merchantsService.updateVerification(id, updateVerificationDto);
  }

  @Post('me/webhook')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Configure webhook settings' })
  async configureWebhook(
    @CurrentUser('merchantId') merchantId: string,
    @Body() configureWebhookDto: ConfigureWebhookDto,
  ) {
    return this.merchantsService.configureWebhook(merchantId, configureWebhookDto);
  }

  @Post('me/settlement')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Configure settlement settings' })
  async configureSettlement(
    @CurrentUser('merchantId') merchantId: string,
    @Body() configureSettlementDto: ConfigureSettlementDto,
  ) {
    return this.merchantsService.configureSettlement(merchantId, configureSettlementDto);
  }

  @Post('me/regenerate-api-key')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Regenerate API key' })
  async regenerateApiKey(@CurrentUser('merchantId') merchantId: string) {
    return this.merchantsService.regenerateApiKey(merchantId);
  }

  @Put(':id/suspend')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Suspend merchant (Admin only)' })
  async suspend(@Param('id') id: string) {
    return this.merchantsService.suspend(id);
  }

  @Put(':id/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate merchant (Admin only)' })
  async activate(@Param('id') id: string) {
    return this.merchantsService.activate(id);
  }

  @Put(':id/close')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Close merchant account' })
  async close(@Param('id') id: string) {
    return this.merchantsService.close(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete merchant (Admin only)' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('id') id: string) {
    return this.merchantsService.delete(id);
  }
}
