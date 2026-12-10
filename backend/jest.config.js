/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/support/loadTestEnv.ts'],
  globalSetup: '<rootDir>/tests/support/globalSetup.ts',
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts'],
};
