// Global test setup for API integration tests
// This file runs once before the entire test suite

import { AppDataSource } from '../src/config/database';

export default async function setup() {
  // Initialize test database connection
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
}
