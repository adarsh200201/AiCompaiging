import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { AppDataSource } from './config/database';
import { User, UserRole } from './models/User';
import { Organization, SubscriptionPlan } from './models/Organization';
import { logger } from './utils/logger';

async function seed() {
  try {
    await AppDataSource.initialize();
    logger.info('Database connected for seeding');

    const userRepo = AppDataSource.getRepository(User);
    const orgRepo = AppDataSource.getRepository(Organization);

    // Create default organization
    let org = await orgRepo.findOne({ where: { name: 'Default Organization' } });
    if (!org) {
      org = orgRepo.create({
        name: 'Default Organization',
        plan: SubscriptionPlan.STARTER,
        isActive: true,
      });
      await orgRepo.save(org);
      logger.info('Created default organization');
    }

    // Create admin user
    const email = 'admin@campaignai.com';
    const password = 'Password123!';
    
    let admin = await userRepo.findOne({ where: { email } });
    if (!admin) {
      const passwordHash = await bcrypt.hash(password, 12);
      admin = userRepo.create({
        email,
        passwordHash,
        firstName: 'System',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        organizationId: org.id,
        isActive: true,
      });
      await userRepo.save(admin);
      logger.info(`Admin user created: ${email} / ${password}`);
    } else {
      logger.info('Admin user already exists');
    }

    logger.info('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
