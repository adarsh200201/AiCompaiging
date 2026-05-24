jest.mock('../../src/config/redis', () => ({
  cacheGet: jest.fn(),
}));

const jwt = require('jsonwebtoken');
const { authenticate, checkTokenBlacklist } = require('../../src/middleware/auth');
const { cacheGet } = require('../../src/config/redis');

describe('auth middleware', () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  const mockedCacheGet = cacheGet;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    jest.clearAllMocks();
  });

  afterEach(() => {
    process.env.JWT_SECRET = originalJwtSecret;
  });

  it('rejects blacklisted access tokens', async () => {
    const req = {
      headers: { authorization: 'Bearer revoked-token' },
    };
    const res = {};
    const next = jest.fn();

    mockedCacheGet.mockResolvedValue(true);

    await checkTokenBlacklist(req, res, next);

    expect(cacheGet).toHaveBeenCalledWith('blacklist:revoked-token');
    expect(next).toHaveBeenCalledTimes(1);
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Token has been revoked');
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('TOKEN_REVOKED');
  });

  it('allows non-blacklisted access tokens', async () => {
    const req = {
      headers: { authorization: 'Bearer active-token' },
    };
    const res = {};
    const next = jest.fn();

    mockedCacheGet.mockResolvedValue(false);

    await checkTokenBlacklist(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('authenticates valid jwt tokens', () => {
    const token = jwt.sign(
      { id: 'user-id', email: 'user@example.com', role: 'admin', organizationId: 'org-id' },
      'test-secret',
    );

    const req = {
      headers: { authorization: `Bearer ${token}` },
    };
    const res = {};
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual(expect.objectContaining({
      id: 'user-id',
      email: 'user@example.com',
      role: 'admin',
      organizationId: 'org-id',
    }));
  });
});
