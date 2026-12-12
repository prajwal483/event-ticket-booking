const config = require('./jest.config');
const { globalSetup, ...unitConfig } = config;
module.exports = { ...unitConfig, testMatch: ['**/tests/unit/**/*.test.ts'] };
