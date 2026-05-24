import { AppDataSource } from '../config/database';
import { Contact, ContactStatus } from '../models/Contact';
import { createError } from '../middleware/errorHandler';
import { parse } from 'csv-parse/sync';
import { logger } from '../utils/logger';

interface FindAllOptions {
  organizationId: string;
  page: number;
  limit: number;
  search?: string;
  tags?: string[];
  status?: ContactStatus;
}

export class ContactService {
  private contactRepo = AppDataSource.getRepository(Contact);

  async getContactStats(organizationId: string): Promise<{
    total: number;
    active: number;
    unsubscribed: number;
    bounced: number;
    spam: number;
  }> {
    const [total, active, unsubscribed, bounced, spam] = await Promise.all([
      this.contactRepo.count({ where: { organizationId } }),
      this.contactRepo.count({ where: { organizationId, status: ContactStatus.ACTIVE } }),
      this.contactRepo.count({ where: { organizationId, status: ContactStatus.UNSUBSCRIBED } }),
      this.contactRepo.count({ where: { organizationId, status: ContactStatus.BOUNCED } }),
      this.contactRepo.count({ where: { organizationId, status: ContactStatus.SPAM } }),
    ]);

    return { total, active, unsubscribed, bounced, spam };
  }

  async findAll(options: FindAllOptions) {
    const { organizationId, page, limit, search, tags, status } = options;
    const qb = this.contactRepo
      .createQueryBuilder('c')
      .where('c.organizationId = :organizationId', { organizationId })
      .orderBy('c.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      qb.andWhere(
        '(c.email ILIKE :s OR c.firstName ILIKE :s OR c.lastName ILIKE :s)',
        { s: `%${search}%` },
      );
    }
    if (status) qb.andWhere('c.status = :status', { status });
    if (tags?.length) {
      qb.andWhere('c.tags && ARRAY[:...tags]::text[]', { tags });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async findById(id: string, organizationId: string): Promise<Contact> {
    const contact = await this.contactRepo.findOne({ where: { id, organizationId } });
    if (!contact) throw createError('Contact not found', 404, 'NOT_FOUND');
    return contact;
  }

  async create(data: Partial<Contact>): Promise<Contact> {
    const existing = await this.contactRepo.findOne({
      where: { email: data.email!, organizationId: data.organizationId },
    });
    if (existing) throw createError('Contact with this email already exists', 409, 'DUPLICATE');
    
    const contact = this.contactRepo.create(data);
    return await this.contactRepo.save(contact);
  }

  async update(id: string, organizationId: string, updates: Partial<Contact>): Promise<Contact> {
    const contact = await this.findById(id, organizationId);
    Object.assign(contact, updates);
    return await this.contactRepo.save(contact);
  }

  async delete(id: string, organizationId: string): Promise<void> {
    const contact = await this.findById(id, organizationId);
    await this.contactRepo.remove(contact);
  }

  async bulkDelete(ids: string[], organizationId: string): Promise<void> {
    await this.contactRepo
      .createQueryBuilder()
      .delete()
      .where('id IN (:...ids)', { ids })
      .andWhere('organizationId = :organizationId', { organizationId })
      .execute();
  }

  async bulkImportContacts(
    organizationId: string,
    contacts: Array<Partial<Contact>>,
    tags?: string[],
  ): Promise<{ imported: number; failed: number; errors: string[] }> {
    let imported = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const input of contacts) {
      try {
        if (!input.email) {
          failed++;
          errors.push('Row missing email');
          continue;
        }

        const mergedTags = [...new Set([...(input.tags || []), ...(tags || [])])];

        await this.create({
          ...input,
          email: input.email.toLowerCase(),
          organizationId,
          tags: mergedTags,
          source: input.source || 'manual_import',
        });

        imported++;
      } catch (error: unknown) {
        failed++;
        errors.push(`${input.email || 'unknown'}: ${(error as Error).message}`);
      }
    }

    return { imported, failed, errors };
  }

  async unsubscribeContact(id: string, organizationId: string): Promise<Contact> {
    const contact = await this.findById(id, organizationId);
    contact.status = ContactStatus.UNSUBSCRIBED;
    contact.unsubscribedAt = new Date();
    return this.contactRepo.save(contact);
  }

  async addTags(id: string, organizationId: string, tags: string[]): Promise<Contact> {
    const contact = await this.findById(id, organizationId);
    const currentTags = contact.tags || [];
    contact.tags = [...new Set([...currentTags, ...tags])];
    return this.contactRepo.save(contact);
  }

  async removeTags(id: string, organizationId: string, tags: string[]): Promise<Contact> {
    const contact = await this.findById(id, organizationId);
    const tagSet = new Set(tags);
    contact.tags = (contact.tags || []).filter((tag) => !tagSet.has(tag));
    return this.contactRepo.save(contact);
  }

  async importFromCsv(buffer: Buffer, organizationId: string): Promise<{ imported: number; failed: number; errors: string[] }> {
    let records: Record<string, string>[];
    try {
      records = parse(buffer, { columns: true, skip_empty_lines: true, trim: true });
    } catch {
      throw createError('Invalid CSV file', 400, 'INVALID_CSV');
    }

    const firstRecord = records[0] as Record<string, unknown> | undefined;
    const headers = firstRecord ? Object.keys(firstRecord) : [];

    if (!headers.some((header) => /^(email|email_address)$/i.test(header))) {
      throw createError('Invalid CSV file', 400, 'INVALID_CSV');
    }

    let imported = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const record of records) {
      try {
        if (!record.email) { failed++; errors.push(`Row missing email`); continue; }
        await this.create({
          email: record.email.toLowerCase(),
          firstName: record.firstName || record.first_name,
          lastName: record.lastName || record.last_name,
          phone: record.phone,
          tags: record.tags ? record.tags.split(',').map((t) => t.trim()) : [],
          organizationId,
          source: 'csv_import',
        });
        imported++;
      } catch (err: unknown) {
        failed++;
        errors.push(`${record.email}: ${(err as Error).message}`);
      }
    }

    logger.info(`CSV import complete: ${imported} imported, ${failed} failed`);
    return { imported, failed, errors };
  }
}
