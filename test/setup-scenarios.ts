import { beforeAll, afterAll } from 'vitest';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

beforeAll(async () => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.DB_HOST = 'localhost';
  process.env.DB_PORT = '5433';
  process.env.DB_USERNAME = 'postgres';
  process.env.DB_PASSWORD = 'postgres';
  process.env.DB_NAME = 'booking_agent';

  // Start Docker Compose for test database
  try {
    await execAsync('docker compose up -d');
    // Wait a bit for PostgreSQL to be ready
    await new Promise((resolve) => setTimeout(resolve, 5000));
  } catch (error) {
    console.error('Failed to start test database:', error);
  }
});

afterAll(async () => {
  // Clean up Docker Compose
  try {
    await execAsync('docker compose down');
  } catch (error) {
    console.error('Failed to stop test database:', error);
  }
});
