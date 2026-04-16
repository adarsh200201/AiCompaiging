import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { AppDataSource } from '../config/database';
import { User, UserRole } from '../models/User';
import { createError } from '../middleware/errorHandler';
import { cacheSet, cacheDel } from '../config/redis';
import { logger } from '../utils/logger';
import { emailService } from './emailService';

interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationId?: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthService {
  private userRepo = AppDataSource.getRepository(User);
  private readonly JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
  private readonly JWT_EXPIRES_IN = '15m';
  private readonly REFRESH_SECRET = process.env.REFRESH_SECRET || 'refresh-secret';
  private readonly REFRESH_EXPIRES_IN = '7d';
  private readonly SALT_ROUNDS = 12;

  async register(dto: RegisterDto): Promise<{ user: Partial<User>; tokens: TokenPair }> {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) {
      throw createError('Email already registered', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.SALT_ROUNDS);
    const user = this.userRepo.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: UserRole.VIEWER,
      organizationId: dto.organizationId || uuidv4(),
    });

    await this.userRepo.save(user);
    logger.info(`New user registered: ${user.email}`);

    const tokens = this.generateTokens(user);

    // Send welcome email (non-blocking)
    emailService.sendWelcome(user.email, user.firstName).catch((err) =>
      logger.error('Failed to send welcome email:', err),
    );

    return { user: this.sanitizeUser(user), tokens };
  }

  async login(email: string, password: string): Promise<{ user: Partial<User>; tokens: TokenPair }> {
    const user = await this.userRepo.findOne({ where: { email, isActive: true } });
    if (!user) {
      throw createError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw createError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    user.lastLoginAt = new Date();
    await this.userRepo.save(user);

    const tokens = this.generateTokens(user);
    logger.info(`User logged in: ${user.email}`);

    return { user: this.sanitizeUser(user), tokens };
  }

  async logout(token: string): Promise<void> {
    // Blacklist the access token for 15 minutes (its TTL)
    await cacheSet(`blacklist:${token}`, true, 15 * 60);
  }

  async refreshToken(refreshToken: string): Promise<TokenPair> {
    try {
      const payload = jwt.verify(refreshToken, this.REFRESH_SECRET) as { id: string };
      const user = await this.userRepo.findOne({ where: { id: payload.id, isActive: true } });
      if (!user) throw createError('User not found', 401, 'UNAUTHORIZED');
      return this.generateTokens(user);
    } catch {
      throw createError('Invalid refresh token', 401, 'INVALID_TOKEN');
    }
  }

  async getProfile(userId: string): Promise<Partial<User>> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw createError('User not found', 404, 'NOT_FOUND');
    return this.sanitizeUser(user);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user) return; // Don't reveal if user exists

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    user.passwordResetToken = token;
    user.passwordResetExpiresAt = expiresAt;
    await this.userRepo.save(user);

    // Send reset email
    await emailService.sendPasswordReset(user.email, token, user.firstName);
    logger.info(`Password reset sent to: ${email}`);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await this.userRepo.findOne({
      where: { passwordResetToken: token },
    });

    if (!user || !user.passwordResetExpiresAt || user.passwordResetExpiresAt < new Date()) {
      throw createError('Invalid or expired reset token', 400, 'INVALID_TOKEN');
    }

    user.passwordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);
    user.passwordResetToken = null!;
    user.passwordResetExpiresAt = null!;
    await this.userRepo.save(user);
  }

  private generateTokens(user: User): TokenPair {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    };

    const accessToken = jwt.sign(payload, this.JWT_SECRET, { expiresIn: this.JWT_EXPIRES_IN });
    const refreshToken = jwt.sign({ id: user.id }, this.REFRESH_SECRET, { expiresIn: this.REFRESH_EXPIRES_IN });

    return { accessToken, refreshToken, expiresIn: 15 * 60 };
  }

  private sanitizeUser(user: User): Partial<User> {
    const { passwordHash, passwordResetToken, passwordResetExpiresAt, ...safe } = user;
    return safe;
  }
}
