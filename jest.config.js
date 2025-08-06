module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    // Говорим Jest искать тесты только в пакете service
    testMatch: ['<rootDir>/packages/service/src/**/*.test.ts'],
  };