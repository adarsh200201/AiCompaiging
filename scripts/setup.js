#!/usr/bin/env node
/**
 * Development setup script
 * Run: node scripts/setup.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Campaign Platform...\n');

// Check Node version
const nodeVersion = process.versions.node;
const [major] = nodeVersion.split('.').map(Number);
if (major < 20) {
  console.error(`❌ Node.js 20+ required. Current: ${nodeVersion}`);
  process.exit(1);
}
console.log(`✅ Node.js ${nodeVersion}`);

// Copy .env files if they don't exist
const envFile = path.join(__dirname, '../packages/api/.env');
const envExample = path.join(__dirname, '../packages/api/.env.example');
if (!fs.existsSync(envFile)) {
  fs.copyFileSync(envExample, envFile);
  console.log('✅ Created packages/api/.env from .env.example');
  console.log('   ⚠️  Please update packages/api/.env with your credentials!');
} else {
  console.log('✅ packages/api/.env already exists');
}

// Install dependencies
console.log('\n📦 Installing dependencies...');
try {
  execSync('npm install', { stdio: 'inherit' });
  console.log('✅ Dependencies installed');
} catch {
  console.error('❌ Failed to install dependencies');
  process.exit(1);
}

console.log('\n✨ Setup complete! Next steps:');
console.log('   1. Edit packages/api/.env with your database credentials');
console.log('   2. Run: make docker-up (to start PostgreSQL + Redis)');
console.log('   3. Run: make dev (to start development servers)');
console.log('\n   API: http://localhost:3001');
console.log('   Web: http://localhost:5173');
