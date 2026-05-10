import { TemplateService } from '../../src/services/templateService';
import { Template, TemplateType } from '../../src/models/Template';

// Mock dependencies
jest.mock('../../src/config/database');

const mockTemplateRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

jest.mock('../../src/config/database', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockTemplateRepo),
  },
}));

describe('TemplateService', () => {
  let templateService: TemplateService;

  beforeEach(() => {
    jest.clearAllMocks();
    templateService = new TemplateService();
  });

  describe('findAll', () => {
    it('should return all templates for organization', async () => {
      const mockTemplates = [
        { id: '1', name: 'Template 1', organizationId: 'org-id' },
        { id: '2', name: 'Template 2', organizationId: 'org-id' },
      ];

      mockTemplateRepo.find.mockResolvedValue(mockTemplates);

      const result = await templateService.findAll('org-id');

      expect(mockTemplateRepo.find).toHaveBeenCalledWith({
        where: { organizationId: 'org-id' },
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockTemplates);
    });

    it('should filter by type when provided', async () => {
      const mockTemplates = [
        { id: '1', name: 'Email Template', type: TemplateType.EMAIL, organizationId: 'org-id' },
      ];

      mockTemplateRepo.find.mockResolvedValue(mockTemplates);

      const result = await templateService.findAll('org-id', TemplateType.EMAIL);

      expect(mockTemplateRepo.find).toHaveBeenCalledWith({
        where: { organizationId: 'org-id', type: TemplateType.EMAIL },
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockTemplates);
    });
  });

  describe('findById', () => {
    it('should return template if found', async () => {
      const mockTemplate = { id: 'template-id', name: 'Test Template', organizationId: 'org-id' };
      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);

      const result = await templateService.findById('template-id', 'org-id');

      expect(mockTemplateRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'template-id', organizationId: 'org-id' }
      });
      expect(result).toEqual(mockTemplate);
    });

    it('should throw error if template not found', async () => {
      mockTemplateRepo.findOne.mockResolvedValue(null);

      await expect(templateService.findById('template-id', 'org-id')).rejects.toThrow('Template not found');
    });
  });

  describe('create', () => {
    const templateData = {
      name: 'New Template',
      type: TemplateType.EMAIL,
      content: 'Hello World',
      organizationId: 'org-id',
    };

    it('should create and save template', async () => {
      const mockTemplate = { id: 'template-id', ...templateData };
      mockTemplateRepo.create.mockReturnValue(mockTemplate);
      mockTemplateRepo.save.mockResolvedValue(mockTemplate);

      const result = await templateService.create(templateData);

      expect(mockTemplateRepo.create).toHaveBeenCalledWith(templateData);
      expect(mockTemplateRepo.save).toHaveBeenCalledWith(mockTemplate);
      expect(result).toEqual(mockTemplate);
    });
  });

  describe('update', () => {
    it('should update template successfully', async () => {
      const mockTemplate = {
        id: 'template-id',
        name: 'Old Name',
        content: 'Old content',
        organizationId: 'org-id',
      };
      const updates = { name: 'New Name', content: 'New content' };

      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);
      mockTemplateRepo.save.mockResolvedValue({ ...mockTemplate, ...updates });

      const result = await templateService.update('template-id', 'org-id', updates);

      expect(mockTemplateRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'template-id', organizationId: 'org-id' }
      });
      expect(mockTemplateRepo.save).toHaveBeenCalledWith({ ...mockTemplate, ...updates });
      expect(result.name).toBe('New Name');
      expect(result.content).toBe('New content');
    });
  });

  describe('delete', () => {
    it('should delete template successfully', async () => {
      const mockTemplate = { id: 'template-id', organizationId: 'org-id' };

      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);

      await templateService.delete('template-id', 'org-id');

      expect(mockTemplateRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'template-id', organizationId: 'org-id' }
      });
      expect(mockTemplateRepo.remove).toHaveBeenCalledWith(mockTemplate);
    });
  });

  describe('renderPreview', () => {
    it('should render template with variable substitution', async () => {
      const mockTemplate = {
        id: 'template-id',
        name: 'Test Template',
        content: 'Hello {{firstName}} {{lastName}}!',
        htmlContent: '<h1>Hello {{firstName}} {{lastName}}!</h1>',
        organizationId: 'org-id',
      };

      const variables = { firstName: 'John', lastName: 'Doe' };

      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);

      const result = await templateService.renderPreview('template-id', 'org-id', variables);

      expect(mockTemplateRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'template-id', organizationId: 'org-id' }
      });
      expect(result.html).toBe('<h1>Hello John Doe!</h1>');
      expect(result.text).toBe('Hello John Doe!');
    });

    it('should handle templates without HTML content', async () => {
      const mockTemplate = {
        id: 'template-id',
        name: 'Text Template',
        content: 'Hello {{name}}!',
        htmlContent: null,
        organizationId: 'org-id',
      };

      const variables = { name: 'Alice' };

      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);

      const result = await templateService.renderPreview('template-id', 'org-id', variables);

      expect(result.html).toBe('Hello Alice!');
      expect(result.text).toBe('Hello Alice!');
    });

    it('should handle variables with whitespace in template', async () => {
      const mockTemplate = {
        id: 'template-id',
        name: 'Test Template',
        content: 'Hello {{ firstName }}, welcome!',
        organizationId: 'org-id',
      };

      const variables = { firstName: 'Bob' };

      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);

      const result = await templateService.renderPreview('template-id', 'org-id', variables);

      expect(result.html).toBe('Hello Bob, welcome!');
      expect(result.text).toBe('Hello Bob, welcome!');
    });

    it('should handle multiple occurrences of the same variable', async () => {
      const mockTemplate = {
        id: 'template-id',
        name: 'Test Template',
        content: '{{greeting}} {{name}}! {{greeting}} again!',
        organizationId: 'org-id',
      };

      const variables = { greeting: 'Hi', name: 'Sam' };

      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);

      const result = await templateService.renderPreview('template-id', 'org-id', variables);

      expect(result.html).toBe('Hi Sam! Hi again!');
      expect(result.text).toBe('Hi Sam! Hi again!');
    });

    it('should leave unsubstituted variables as-is', async () => {
      const mockTemplate = {
        id: 'template-id',
        name: 'Test Template',
        content: 'Hello {{firstName}} {{lastName}}!',
        organizationId: 'org-id',
      };

      const variables = { firstName: 'John' }; // lastName not provided

      mockTemplateRepo.findOne.mockResolvedValue(mockTemplate);

      const result = await templateService.renderPreview('template-id', 'org-id', variables);

      expect(result.html).toBe('Hello John {{lastName}}!');
      expect(result.text).toBe('Hello John {{lastName}}!');
    });
  });
});