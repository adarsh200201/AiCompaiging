import { ContactService } from '../../src/services/contactService';
import { Contact, ContactStatus } from '../../src/models/Contact';

// Mock dependencies
jest.mock('../../src/config/database');
jest.mock('../../src/utils/logger');

const mockContactRepo = {
  createQueryBuilder: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockQueryBuilder = {
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  getManyAndCount: jest.fn(),
  delete: jest.fn().mockReturnThis(),
  execute: jest.fn(),
};

mockContactRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder);

jest.mock('../../src/config/database', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockContactRepo),
  },
}));

var mockLogger: { info: jest.Mock };

jest.mock('../../src/utils/logger', () => {
  mockLogger = {
    info: jest.fn(),
  };
  return {
    logger: mockLogger,
  };
});

describe('ContactService', () => {
  let contactService: ContactService;

  beforeEach(() => {
    jest.clearAllMocks();
    contactService = new ContactService();
  });

  describe('findAll', () => {
    const options = {
      organizationId: 'org-id',
      page: 1,
      limit: 10,
      search: 'john',
      tags: ['vip'],
      status: ContactStatus.ACTIVE,
    };

    it('should return paginated contacts with filters', async () => {
      const mockContacts = [
        { id: '1', email: 'john@example.com' },
        { id: '2', email: 'jane@example.com' },
      ];
      const total = 2;

      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockContacts, total]);

      const result = await contactService.findAll(options);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('c.organizationId = :organizationId', { organizationId: 'org-id' });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(c.email ILIKE :s OR c.firstName ILIKE :s OR c.lastName ILIKE :s)',
        { s: '%john%' }
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('c.status = :status', { status: ContactStatus.ACTIVE });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('c.tags && ARRAY[:...tags]::text[]', { tags: ['vip'] });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('c.createdAt', 'DESC');
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        data: mockContacts,
        total,
        page: 1,
        limit: 10,
      });
    });
  });

  describe('findById', () => {
    it('should return contact if found', async () => {
      const mockContact = { id: 'contact-id', email: 'test@example.com', organizationId: 'org-id' };
      mockContactRepo.findOne.mockResolvedValue(mockContact);

      const result = await contactService.findById('contact-id', 'org-id');

      expect(mockContactRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'contact-id', organizationId: 'org-id' }
      });
      expect(result).toEqual(mockContact);
    });

    it('should throw error if contact not found', async () => {
      mockContactRepo.findOne.mockResolvedValue(null);

      await expect(contactService.findById('contact-id', 'org-id')).rejects.toThrow('Contact not found');
    });
  });

  describe('create', () => {
    const contactData = {
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
      organizationId: 'org-id',
    };

    it('should create contact successfully', async () => {
      const mockContact = { id: 'contact-id', ...contactData };
      mockContactRepo.findOne.mockResolvedValue(null);
      mockContactRepo.create.mockReturnValue(mockContact);
      mockContactRepo.save.mockResolvedValue(mockContact);

      const result = await contactService.create(contactData);

      expect(mockContactRepo.findOne).toHaveBeenCalledWith({
        where: { email: contactData.email, organizationId: 'org-id' }
      });
      expect(mockContactRepo.create).toHaveBeenCalledWith(contactData);
      expect(mockContactRepo.save).toHaveBeenCalledWith(mockContact);
      expect(result).toEqual(mockContact);
    });

    it('should throw error if email already exists', async () => {
      mockContactRepo.findOne.mockResolvedValue({ email: contactData.email });

      await expect(contactService.create(contactData)).rejects.toThrow('Contact with this email already exists');
    });
  });

  describe('update', () => {
    it('should update contact successfully', async () => {
      const mockContact = {
        id: 'contact-id',
        email: 'old@example.com',
        firstName: 'Old Name',
        organizationId: 'org-id',
      };
      const updates = { firstName: 'New Name' };

      mockContactRepo.findOne.mockResolvedValue(mockContact);
      mockContactRepo.save.mockResolvedValue({ ...mockContact, ...updates });

      const result = await contactService.update('contact-id', 'org-id', updates);

      expect(mockContactRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'contact-id', organizationId: 'org-id' }
      });
      expect(mockContactRepo.save).toHaveBeenCalledWith({ ...mockContact, ...updates });
      expect(result.firstName).toBe('New Name');
    });
  });

  describe('delete', () => {
    it('should delete contact successfully', async () => {
      const mockContact = { id: 'contact-id', organizationId: 'org-id' };

      mockContactRepo.findOne.mockResolvedValue(mockContact);

      await contactService.delete('contact-id', 'org-id');

      expect(mockContactRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'contact-id', organizationId: 'org-id' }
      });
      expect(mockContactRepo.remove).toHaveBeenCalledWith(mockContact);
    });
  });

  describe('bulkDelete', () => {
    it('should delete multiple contacts', async () => {
      const ids = ['id1', 'id2', 'id3'];
      const organizationId = 'org-id';

      await contactService.bulkDelete(ids, organizationId);

      expect(mockQueryBuilder.delete).toHaveBeenCalled();
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('id IN (:...ids)', { ids });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('organizationId = :organizationId', { organizationId });
      expect(mockQueryBuilder.execute).toHaveBeenCalled();
    });
  });

  describe('importFromCsv', () => {
    it('should import valid CSV data successfully', async () => {
      const csvBuffer = Buffer.from('email,firstName,lastName\njohn@example.com,John,Doe\njane@example.com,Jane,Smith');
      const organizationId = 'org-id';

      // Mock successful creation
      mockContactRepo.findOne.mockResolvedValue(null);
      mockContactRepo.create.mockReturnValue({});
      mockContactRepo.save.mockResolvedValue({});

      const result = await contactService.importFromCsv(csvBuffer, organizationId);

      expect(result.imported).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.errors).toHaveLength(0);
      expect(mockContactRepo.save).toHaveBeenCalledTimes(2);
      expect(mockLogger.info).toHaveBeenCalledWith('CSV import complete: 2 imported, 0 failed');
    });

    it('should handle CSV with missing email', async () => {
      const csvBuffer = Buffer.from('email,firstName\n,john\njane@example.com,Jane');
      const organizationId = 'org-id';

      mockContactRepo.findOne.mockResolvedValue(null);
      mockContactRepo.create.mockReturnValue({});
      mockContactRepo.save.mockResolvedValue({});

      const result = await contactService.importFromCsv(csvBuffer, organizationId);

      expect(result.imported).toBe(1);
      expect(result.failed).toBe(1);
      expect(result.errors).toContain('Row missing email');
    });

    it('should handle duplicate emails', async () => {
      const csvBuffer = Buffer.from('email,firstName\njohn@example.com,John\njohn@example.com,Jane');
      const organizationId = 'org-id';

      // First contact succeeds
      mockContactRepo.findOne.mockResolvedValueOnce(null);
      mockContactRepo.create.mockReturnValueOnce({});
      mockContactRepo.save.mockResolvedValueOnce({});

      // Second contact fails (duplicate)
      mockContactRepo.findOne.mockResolvedValueOnce({ email: 'john@example.com' });

      const result = await contactService.importFromCsv(csvBuffer, organizationId);

      expect(result.imported).toBe(1);
      expect(result.failed).toBe(1);
      expect(result.errors).toContain('john@example.com: Contact with this email already exists');
    });

    it('should throw error for invalid CSV format', async () => {
      const invalidCsvBuffer = Buffer.from('invalid,csv,data\nwithout,proper,headers');

      await expect(contactService.importFromCsv(invalidCsvBuffer, 'org-id')).rejects.toThrow('Invalid CSV file');
    });

    it('should handle alternative column names', async () => {
      const csvBuffer = Buffer.from('email,first_name,last_name\njohn@example.com,John,Doe');
      const organizationId = 'org-id';

      mockContactRepo.findOne.mockResolvedValue(null);
      mockContactRepo.create.mockReturnValue({});
      mockContactRepo.save.mockResolvedValue({});

      await contactService.importFromCsv(csvBuffer, organizationId);

      expect(mockContactRepo.create).toHaveBeenCalledWith({
        email: 'john@example.com',
        firstName: 'John',
        lastName: 'Doe',
        phone: undefined,
        tags: [],
        organizationId: 'org-id',
        source: 'csv_import',
      });
    });

    it('should parse tags from CSV', async () => {
      const csvBuffer = Buffer.from('email,firstName,tags\njohn@example.com,John,"vip, premium"');
      const organizationId = 'org-id';

      mockContactRepo.findOne.mockResolvedValue(null);
      mockContactRepo.create.mockReturnValue({});
      mockContactRepo.save.mockResolvedValue({});

      await contactService.importFromCsv(csvBuffer, organizationId);

      expect(mockContactRepo.create).toHaveBeenCalledWith({
        email: 'john@example.com',
        firstName: 'John',
        lastName: undefined,
        phone: undefined,
        tags: ['vip', 'premium'],
        organizationId: 'org-id',
        source: 'csv_import',
      });
    });
  });
});