import { AppDataSource } from '../src/config/database';
import { stopWorkers } from '../src/workers';

export default async function teardown() {
  try {
    await stopWorkers();
  } catch {
    // Tests may not initialize workers in every run.
  }

  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}
