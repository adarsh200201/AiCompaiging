import { AppDataSource } from '../config/database';
import { Template, TemplateType } from '../models/Template';
import { createError } from '../middleware/errorHandler';

export class TemplateService {
  private templateRepo = AppDataSource.getRepository(Template);

  async findAll(organizationId: string, type?: TemplateType): Promise<Template[]> {
    const where: Record<string, unknown> = { organizationId };
    if (type) where.type = type;
    return await this.templateRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async findById(id: string, organizationId: string): Promise<Template> {
    const template = await this.templateRepo.findOne({ where: { id, organizationId } });
    if (!template) throw createError('Template not found', 404, 'NOT_FOUND');
    return template;
  }

  async create(data: Partial<Template>): Promise<Template> {
    const template = this.templateRepo.create(data);
    return await this.templateRepo.save(template);
  }

  async update(id: string, organizationId: string, updates: Partial<Template>): Promise<Template> {
    const template = await this.findById(id, organizationId);
    Object.assign(template, updates);
    return await this.templateRepo.save(template);
  }

  async delete(id: string, organizationId: string): Promise<void> {
    const template = await this.findById(id, organizationId);
    await this.templateRepo.remove(template);
  }

  async renderPreview(id: string, organizationId: string, variables: Record<string, string>): Promise<{ html: string; text: string }> {
    const template = await this.findById(id, organizationId);

    let html = template.htmlContent || template.content;
    let text = template.content;

    // Simple mustache-style variable substitution
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      html = html.replace(regex, value);
      text = text.replace(regex, value);
    }

    return { html, text };
  }
}
