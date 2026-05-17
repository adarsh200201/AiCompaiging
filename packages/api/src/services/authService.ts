import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { AppDataSource } from '../config/database';
import { User, UserRole } from '../models/User';
import { Organization, SubscriptionPlan } from '../models/Organization';
import { createError } from '../middleware/errorHandler';
import { cacheSet, cacheDel } from '../config/redis';
import { logger } from '../utils/logger';
import { emailService } from './emailService';

interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationName?: string;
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

  async register(dto: RegisterDto): Promise<{ user: Partial<User>; tokens: TokenPair; requiresVerification: boolean }> {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) {
      throw createError('Email already registered', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.SALT_ROUNDS);

    // Use a transaction: create org → create user → link owner
    const result = await AppDataSource.transaction(async (manager) => {
      const orgRepo = manager.getRepository(Organization);
      const userRepo = manager.getRepository(User);

      // 1. Create the organization first so the FK is satisfied
      const orgName = dto.organizationName || `${dto.firstName}'s Organization`;
      const org = orgRepo.create({
        name: orgName,
        plan: SubscriptionPlan.FREE,
        isActive: true,
        maxContacts: 500,
        maxCampaigns: 5,
      });
      await orgRepo.save(org);

      // 2. Create user linked to the new org
      const user = userRepo.create({
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: UserRole.ADMIN,  // First user of an org is admin
        organizationId: org.id,
      });
      await userRepo.save(user);

      // 3. Update org owner now that we have the user id
      org.ownerId = user.id;
      await orgRepo.save(org);

      return user;
    });

    // Send a welcome email (non-blocking, don't fail registration if email fails)
    emailService.sendWelcome(result.email, result.firstName).catch((err) =>
      logger.error('Failed to send welcome email:', err),
    );
    logger.info(`New user registered: ${result.email}`);

    const tokens = this.generateTokens(result);

    return {
      user: this.sanitizeUser(result),
      tokens,
      requiresVerification: false,
    };
  }

  async login(email: string, password: string): Promise<{ user: Partial<User>; tokens: TokenPair }> {
    const user = await this.userRepo.findOne({ where: { email, isActive: true } });
    if (!user) {
      throw createError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    if (process.env.REQUIRE_EMAIL_VERIFICATION === 'true' && !user.emailVerifiedAt) {
      throw createError('Email not verified. Please check your email for verification instructions.', 401, 'EMAIL_NOT_VERIFIED');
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
    let payload: { id: string };

    try {
      payload = jwt.verify(refreshToken, this.REFRESH_SECRET) as { id: string };
    } catch {
      throw createError('Invalid refresh token', 401, 'INVALID_TOKEN');
    }

    const user = await this.userRepo.findOne({ where: { id: payload.id, isActive: true } });
    if (!user) throw createError('User not found', 401, 'UNAUTHORIZED');
    return this.generateTokens(user);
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

  async verifyEmail(token: string): Promise<{ user: Partial<User>; tokens: TokenPair }> {
    // For now, we'll use a simple token approach. In production, you might want to store verification tokens in the database
    // For this implementation, we'll decode the token to get user info (this is simplified)
    try {
      const payload = jwt.verify(token, this.JWT_SECRET) as { id: string; type: string };
      if (payload.type !== 'email_verification') {
        throw new Error('Invalid token type');
      }

      const user = await this.userRepo.findOne({ where: { id: payload.id, isActive: true } });
      if (!user) throw createError('User not found', 404, 'NOT_FOUND');
      if (user.emailVerifiedAt) throw createError('Email already verified', 400, 'ALREADY_VERIFIED');

      user.emailVerifiedAt = new Date();
      await this.userRepo.save(user);

      const tokens = this.generateTokens(user);
      logger.info(`Email verified for user: ${user.email}`);

      // Send welcome email now that they're verified
      emailService.sendWelcome(user.email, user.firstName).catch((err) =>
        logger.error('Failed to send welcome email:', err),
      );

      return { user: this.sanitizeUser(user), tokens };
    } catch {
      throw createError('Invalid verification token', 400, 'INVALID_TOKEN');
    }
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.userRepo.findOne({ where: { email, isActive: true } });
    if (!user) return; // Don't reveal if user exists
    if (user.emailVerifiedAt) throw createError('Email already verified', 400, 'ALREADY_VERIFIED');

    const verificationToken = uuidv4();
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // In a real implementation, you'd store this token in the database
    // For now, we'll create a JWT token for verification
    const token = jwt.sign(
      { id: user.id, type: 'email_verification' },
      this.JWT_SECRET,
      { expiresIn: '24h' }
    );

    await emailService.sendEmailVerification(user.email, token, user.firstName);
    logger.info(`Verification email resent to: ${email}`);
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
    const {
      passwordHash,
      passwordResetToken,
      passwordResetExpiresAt,
      isActive,
      lastLoginAt,
      ...safe
    } = user;
    return safe;
  }
}
