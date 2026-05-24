import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../src/services/authService';
import { User, UserRole } from '../../src/models/User';

// Mock dependencies
jest.mock('../../src/config/database');
jest.mock('../../src/config/redis');
jest.mock('../../src/utils/logger');
jest.mock('../../src/services/emailService');

const mockUserRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

const mockOrgRepo = {
  create: jest.fn(),
  save: jest.fn(),
};

const mockManager = {
  getRepository: jest.fn(),
};

const mockTransaction = jest.fn();

jest.mock('../../src/config/database', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockUserRepo),
    transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

var mockCacheSet: jest.Mock;
var mockCacheDel: jest.Mock;

jest.mock('../../src/config/redis', () => {
  mockCacheSet = jest.fn();
  mockCacheDel = jest.fn();
  return {
    cacheSet: mockCacheSet,
    cacheDel: mockCacheDel,
  };
});

var mockLogger: { info: jest.Mock; error: jest.Mock };

jest.mock('../../src/utils/logger', () => {
  mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
  };
  return {
    logger: mockLogger,
  };
});

var mockEmailService: { sendWelcome: jest.Mock; sendPasswordReset: jest.Mock; sendEmailVerification: jest.Mock };

jest.mock('../../src/services/emailService', () => {
  mockEmailService = {
    sendWelcome: jest.fn(),
    sendPasswordReset: jest.fn(),
    sendEmailVerification: jest.fn(),
  };
  return {
    emailService: mockEmailService,
  };
});

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = new AuthService();

    mockEmailService.sendWelcome.mockResolvedValue({ success: true });
    mockEmailService.sendPasswordReset.mockResolvedValue({ success: true });
    mockEmailService.sendEmailVerification.mockResolvedValue({ success: true });

    mockManager.getRepository.mockImplementation((entity) => {
      if (entity && (entity as { name?: string }).name === 'Organization') {
        return mockOrgRepo;
      }
      return mockUserRepo;
    });

    mockTransaction.mockImplementation(async (callback: (manager: typeof mockManager) => Promise<unknown>) => callback(mockManager));
  });

  describe('register', () => {
    const registerDto = {
      email: 'test@example.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('should register a new user successfully', async () => {
      const mockOrg = {
        id: 'org-id',
        name: `${registerDto.firstName}'s Organization`,
        ownerId: null,
      };
      const mockUser = {
        id: 'user-id',
        email: registerDto.email,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        role: UserRole.ADMIN,
        organizationId: 'org-id',
      };

      mockUserRepo.findOne.mockResolvedValue(null);
      mockOrgRepo.create.mockReturnValue(mockOrg);
      mockOrgRepo.save
        .mockResolvedValueOnce(mockOrg)
        .mockResolvedValueOnce({ ...mockOrg, ownerId: mockUser.id });
      mockUserRepo.create.mockReturnValue(mockUser);
      mockUserRepo.save.mockResolvedValue(mockUser);

      const result = await authService.register(registerDto);

      expect(mockUserRepo.findOne).toHaveBeenCalledWith({ where: { email: registerDto.email } });
      expect(mockUserRepo.create).toHaveBeenCalledWith({
        email: registerDto.email,
        passwordHash: expect.any(String),
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        role: UserRole.ADMIN,
        organizationId: 'org-id',
      });
      expect(mockUserRepo.save).toHaveBeenCalledWith(mockUser);
      expect(mockEmailService.sendWelcome).toHaveBeenCalledWith(registerDto.email, registerDto.firstName);
      expect(result.user).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        role: mockUser.role,
        organizationId: mockUser.organizationId,
      });
      expect(result.tokens).toHaveProperty('accessToken');
      expect(result.tokens).toHaveProperty('refreshToken');
      expect(result.tokens).toHaveProperty('expiresIn', 15 * 60);
    });

    it('should throw error if email already exists', async () => {
      mockUserRepo.findOne.mockResolvedValue({ email: registerDto.email });

      await expect(authService.register(registerDto)).rejects.toThrow('Email already registered');
      expect(mockUserRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login user successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: loginData.email,
        passwordHash: await bcrypt.hash(loginData.password, 12),
        isActive: true,
        lastLoginAt: null,
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.VIEWER,
        organizationId: 'org-id',
      };

      mockUserRepo.findOne.mockResolvedValue(mockUser);
      mockUserRepo.save.mockResolvedValue(mockUser);

      const result = await authService.login(loginData.email, loginData.password);

      expect(mockUserRepo.findOne).toHaveBeenCalledWith({
        where: { email: loginData.email, isActive: true }
      });
      expect(mockUserRepo.save).toHaveBeenCalledWith(mockUser);
      expect(mockUser.lastLoginAt).toBeInstanceOf(Date);
      expect(result.user).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        role: mockUser.role,
        organizationId: mockUser.organizationId,
      });
      expect(result.tokens).toHaveProperty('accessToken');
    });

    it('should throw error for invalid credentials - user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(authService.login(loginData.email, loginData.password)).rejects.toThrow('Invalid credentials');
    });

    it('should throw error for invalid credentials - wrong password', async () => {
      const mockUser = {
        id: 'user-id',
        email: loginData.email,
        passwordHash: await bcrypt.hash('wrongpassword', 12),
        isActive: true,
      };

      mockUserRepo.findOne.mockResolvedValue(mockUser);

      await expect(authService.login(loginData.email, loginData.password)).rejects.toThrow('Invalid credentials');
    });
  });

  describe('logout', () => {
    it('should blacklist the token', async () => {
      const token = 'access-token';

      await authService.logout(token);

      expect(mockCacheSet).toHaveBeenCalledWith(`blacklist:${token}`, true, 15 * 60);
    });
  });

  describe('refreshToken', () => {
    it('should generate new tokens for valid refresh token', async () => {
      const refreshToken = jwt.sign({ id: 'user-id' }, 'refresh-secret');
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: UserRole.ADMIN,
        organizationId: 'org-id',
        isActive: true,
      };

      mockUserRepo.findOne.mockResolvedValue(mockUser);

      const result = await authService.refreshToken(refreshToken);

      expect(mockUserRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'user-id', isActive: true }
      });
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('expiresIn', 15 * 60);
    });

    it('should throw error for invalid refresh token', async () => {
      await expect(authService.refreshToken('invalid-token')).rejects.toThrow('Invalid refresh token');
    });

    it('should throw error if user not found', async () => {
      const refreshToken = jwt.sign({ id: 'user-id' }, 'refresh-secret');
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(authService.refreshToken(refreshToken)).rejects.toThrow('User not found');
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.ADMIN,
        organizationId: 'org-id',
        passwordHash: 'hashed',
      };

      mockUserRepo.findOne.mockResolvedValue(mockUser);

      const result = await authService.getProfile('user-id');

      expect(mockUserRepo.findOne).toHaveBeenCalledWith({ where: { id: 'user-id' } });
      expect(result).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        role: mockUser.role,
        organizationId: mockUser.organizationId,
      });
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should throw error if user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(authService.getProfile('user-id')).rejects.toThrow('User not found');
    });
  });

  describe('forgotPassword', () => {
    it('should send reset email for existing user', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        firstName: 'John',
        passwordResetToken: null,
        passwordResetExpiresAt: null,
      };

      mockUserRepo.findOne.mockResolvedValue(mockUser);
      mockUserRepo.save.mockResolvedValue(mockUser);

      await authService.forgotPassword('test@example.com');

      expect(mockUserRepo.findOne).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
      expect(mockUser.passwordResetToken).toBeTruthy();
      expect(mockUser.passwordResetExpiresAt).toBeInstanceOf(Date);
      expect(mockEmailService.sendPasswordReset).toHaveBeenCalledWith(
        'test@example.com',
        mockUser.passwordResetToken,
        'John'
      );
    });

    it('should not reveal if user does not exist', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(authService.forgotPassword('nonexistent@example.com')).resolves.toBeUndefined();
      expect(mockEmailService.sendPasswordReset).not.toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    it('should reset password with valid token', async () => {
      const token = 'reset-token';
      const mockUser = {
        id: 'user-id',
        passwordResetToken: token,
        passwordResetExpiresAt: new Date(Date.now() + 60 * 1000), // Future date
        passwordHash: 'old-hash',
      };

      mockUserRepo.findOne.mockResolvedValue(mockUser);
      mockUserRepo.save.mockResolvedValue(mockUser);

      await authService.resetPassword(token, 'newpassword123');

      expect(mockUserRepo.findOne).toHaveBeenCalledWith({
        where: { passwordResetToken: token }
      });
      expect(mockUser.passwordHash).not.toBe('old-hash');
      expect(mockUser.passwordResetToken).toBeNull();
      expect(mockUser.passwordResetExpiresAt).toBeNull();
    });

    it('should throw error for invalid token', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(authService.resetPassword('invalid-token', 'newpassword')).rejects.toThrow('Invalid or expired reset token');
    });

    it('should throw error for expired token', async () => {
      const mockUser = {
        passwordResetToken: 'token',
        passwordResetExpiresAt: new Date(Date.now() - 60 * 1000), // Past date
      };

      mockUserRepo.findOne.mockResolvedValue(mockUser);

      await expect(authService.resetPassword('token', 'newpassword')).rejects.toThrow('Invalid or expired reset token');
    });
  });
});