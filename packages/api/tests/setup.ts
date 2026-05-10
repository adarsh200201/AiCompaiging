// Global test setup for API integration tests
// This file runs once before the entire test suite

import { AppDataSource } from '../src/config/database';

export default async function setup() {
  // Only initialize database for integration tests
  if (process.env.NODE_ENV === 'test' && process.argv.includes('integration')) {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
  }
}
