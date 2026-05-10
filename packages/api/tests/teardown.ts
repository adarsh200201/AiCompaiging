import { AppDataSource } from '../src/config/database';

export default async function teardown() {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}
