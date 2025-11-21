import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { User, WalletType, KYCStatus, UserRole } from './user.entity';
import { CreateUserDto, UpdateUserDto, UpdateKYCStatusDto } from './dto/user.dto';
import {
  NotFoundException,
  ConflictException,
} from '../../common/exceptions';
import * as crypto from 'crypto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    this.logger.log(`Creating user with pubkey: ${dto.pubkey}`);

    // Check if user already exists
    const existingUser = await this.findByPubkey(dto.pubkey);
    if (existingUser) {
      throw new ConflictException('User with this pubkey already exists');
    }

    // Check email uniqueness if provided
    if (dto.email) {
      const emailExists = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      if (emailExists) {
        throw new ConflictException('Email already in use');
      }
    }

    const user = this.userRepository.create({
      ...dto,
      role: UserRole.USER,
      isActive: true,
    });

    const savedUser = await this.userRepository.save(user);
    this.logger.log(`User created successfully: ${savedUser.id}`);

    return savedUser;
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['wallets', 'transactions'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async findByPubkey(pubkey: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { pubkey },
      relations: ['wallets'],
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
    });
  }

  async findAll(page: number = 1, limit: number = 20): Promise<{ users: User[]; total: number }> {
    const [users, total] = await this.userRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { users, total };
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    this.logger.log(`Updating user: ${id}`);

    const user = await this.findById(id);

    // Check email uniqueness if being updated
    if (dto.email && dto.email !== user.email) {
      const emailExists = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      if (emailExists) {
        throw new ConflictException('Email already in use');
      }
    }

    Object.assign(user, dto);
    const updatedUser = await this.userRepository.save(user);

    this.logger.log(`User updated successfully: ${id}`);
    return updatedUser;
  }

  async updateKycStatus(id: string, dto: UpdateKYCStatusDto): Promise<User> {
    this.logger.log(`Updating KYC status for user: ${id}`);

    const user = await this.findById(id);

    user.kycStatus = dto.kycStatus;
    if (dto.kycData) {
      user.kycData = {
        ...user.kycData,
        ...dto.kycData,
        verifiedAt: dto.kycStatus === KYCStatus.BASIC || dto.kycStatus === KYCStatus.PREMIUM
          ? new Date()
          : user.kycData?.verifiedAt,
      };
    }

    const updatedUser = await this.userRepository.save(user);
    this.logger.log(`KYC status updated for user: ${id} to ${dto.kycStatus}`);

    return updatedUser;
  }

  async updateRole(id: string, role: UserRole): Promise<User> {
    this.logger.log(`Updating role for user: ${id} to ${role}`);

    const user = await this.findById(id);
    user.role = role;

    return this.userRepository.save(user);
  }

  async verifyEmail(id: string): Promise<User> {
    this.logger.log(`Verifying email for user: ${id}`);

    const user = await this.findById(id);
    user.emailVerified = true;

    return this.userRepository.save(user);
  }

  async verifyPhone(id: string): Promise<User> {
    this.logger.log(`Verifying phone for user: ${id}`);

    const user = await this.findById(id);
    user.phoneVerified = true;

    return this.userRepository.save(user);
  }

  async enable2FA(id: string, secret: string): Promise<User> {
    this.logger.log(`Enabling 2FA for user: ${id}`);

    const user = await this.findById(id);
    user.twoFactorEnabled = true;
    user.twoFactorSecret = secret;

    return this.userRepository.save(user);
  }

  async disable2FA(id: string): Promise<User> {
    this.logger.log(`Disabling 2FA for user: ${id}`);

    const user = await this.findById(id);
    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;

    return this.userRepository.save(user);
  }

  async updateLastLogin(id: string, ip: string): Promise<void> {
    await this.userRepository.update(id, {
      lastLoginAt: new Date(),
      lastLoginIp: ip,
    });
  }

  async deactivate(id: string): Promise<User> {
    this.logger.log(`Deactivating user: ${id}`);

    const user = await this.findById(id);
    user.isActive = false;

    return this.userRepository.save(user);
  }

  async activate(id: string): Promise<User> {
    this.logger.log(`Activating user: ${id}`);

    const user = await this.findById(id);
    user.isActive = true;

    return this.userRepository.save(user);
  }

  async delete(id: string): Promise<void> {
    this.logger.log(`Deleting user: ${id}`);

    const user = await this.findById(id);
    await this.userRepository.remove(user);

    this.logger.log(`User deleted successfully: ${id}`);
  }

  async getUserStats(id: string): Promise<{
    totalWallets: number;
    totalTransactions: number;
    totalVolume: string;
    kycStatus: KYCStatus;
  }> {
    const user = await this.findById(id);

    return {
      totalWallets: user.wallets?.length || 0,
      totalTransactions: user.transactions?.length || 0,
      totalVolume: '0', // Will be calculated from actual transactions
      kycStatus: user.kycStatus,
    };
  }
}
