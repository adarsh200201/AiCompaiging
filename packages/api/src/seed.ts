import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { AppDataSource } from './config/database';
import { User, UserRole } from './models/User';
import { Organization, SubscriptionPlan } from './models/Organization';
import { Contact, ContactStatus } from './models/Contact';
import { Template, TemplateType } from './models/Template';
import { Campaign, CampaignStatus, CampaignType } from './models/Campaign';
import { logger } from './utils/logger';

async function seed() {
  try {
    await AppDataSource.initialize();
    logger.info('Database connected for seeding');

    const userRepo = AppDataSource.getRepository(User);
    const orgRepo = AppDataSource.getRepository(Organization);
    const contactRepo = AppDataSource.getRepository(Contact);
    const templateRepo = AppDataSource.getRepository(Template);
    const campaignRepo = AppDataSource.getRepository(Campaign);

    // Create default organization
    let org = await orgRepo.findOne({ where: { name: 'Default Organization' } });
    if (!org) {
      org = orgRepo.create({
        name: 'Default Organization',
        plan: SubscriptionPlan.STARTER,
        isActive: true,
        maxContacts: 5000,
        maxCampaigns: 100,
      });
      await orgRepo.save(org);
      logger.info('✅ Created default organization');
    } else {
      logger.info('Organization already exists');
    }

    // Create admin user
    const adminEmail = 'admin@campaignai.com';
    const adminPassword = 'Password123!';
    
    let admin = await userRepo.findOne({ where: { email: adminEmail } });
    if (!admin) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      admin = userRepo.create({
        email: adminEmail,
        passwordHash,
        firstName: 'System',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        organizationId: org.id,
        isActive: true,
        emailVerifiedAt: new Date(),
      });
      await userRepo.save(admin);
      org.ownerId = admin.id;
      await orgRepo.save(org);
      logger.info(`✅ Admin user created: ${adminEmail} / ${adminPassword}`);
    } else {
      logger.info('Admin user already exists');
    }

    // Create demo user
    const demoEmail = 'demo@campaignai.com';
    const demoPassword = 'Demo123!';
    let demoUser = await userRepo.findOne({ where: { email: demoEmail } });
    if (!demoUser) {
      const passwordHash = await bcrypt.hash(demoPassword, 12);
      demoUser = userRepo.create({
        email: demoEmail,
        passwordHash,
        firstName: 'Demo',
        lastName: 'User',
        role: UserRole.MANAGER,
        organizationId: org.id,
        isActive: true,
        emailVerifiedAt: new Date(),
      });
      await userRepo.save(demoUser);
      logger.info(`✅ Demo user created: ${demoEmail} / ${demoPassword}`);
    }

    // Create sample contacts
    const sampleContacts = [
      { email: 'john.doe@example.com', firstName: 'John', lastName: 'Doe' },
      { email: 'jane.smith@example.com', firstName: 'Jane', lastName: 'Smith' },
      { email: 'alice.johnson@example.com', firstName: 'Alice', lastName: 'Johnson' },
      { email: 'bob.wilson@example.com', firstName: 'Bob', lastName: 'Wilson' },
      { email: 'carol.miller@example.com', firstName: 'Carol', lastName: 'Miller' },
    ];

    for (const contactData of sampleContacts) {
      const exists = await contactRepo.findOne({
        where: { email: contactData.email, organizationId: org.id },
      });
      if (!exists) {
        const contact = contactRepo.create({
          ...contactData,
          organizationId: org.id,
          status: ContactStatus.ACTIVE,
          tags: ['demo', 'sample'],
          source: 'seed',
        });
        await contactRepo.save(contact);
      }
    }
    logger.info(`✅ Created sample contacts`);

    // Create email template
    let emailTemplate = await templateRepo.findOne({
      where: { name: 'Welcome Email', organizationId: org.id },
    });
    if (!emailTemplate) {
      emailTemplate = templateRepo.create({
        organizationId: org.id,
        createdById: admin.id,
        name: 'Welcome Email',
        type: TemplateType.EMAIL,
        subject: 'Welcome to Campaign Platform {{firstName}}!',
        content: 'Hello {{firstName}},\n\nWelcome to our campaign platform!\n\nBest regards,\nThe Team',
        htmlContent: '<h1>Welcome {{firstName}}!</h1><p>Welcome to our campaign platform!</p>',
        variables: ['firstName'],
        isDefault: true,
      });
      await templateRepo.save(emailTemplate);
      logger.info('✅ Created welcome email template');
    }

    // Create sample campaign
    let campaign = await campaignRepo.findOne({
      where: { name: 'Welcome Campaign', organizationId: org.id },
    });
    if (!campaign) {
      const contacts = await contactRepo.find({
        where: { organizationId: org.id },
        take: 5,
      });
      campaign = campaignRepo.create({
        name: 'Welcome Campaign',
        description: 'A sample welcome campaign',
        type: CampaignType.EMAIL,
        status: CampaignStatus.DRAFT,
        organizationId: org.id,
        createdById: admin.id,
        templateId: emailTemplate.id,
        recipientContactIds: contacts.map((c) => c.id),
        totalRecipients: contacts.length,
        audienceFilters: { tags: ['demo'] },
      });
      await campaignRepo.save(campaign);
      logger.info('✅ Created sample campaign');
    }

    logger.info('✨ Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();
