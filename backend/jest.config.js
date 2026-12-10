/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Integration tests share one SQLite file, so test files must run one at a time.
  maxWorkers: 1,
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/support/loadTestEnv.ts'],
  globalSetup: '<rootDir>/tests/support/globalSetup.ts',
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts'],
};
