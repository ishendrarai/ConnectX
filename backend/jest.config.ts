import type { Config } from 'jest'

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: './src',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      tsconfig: {
        strict: true,
        esModuleInterop: true,
      },
    }],
  },
  // Extend timeout — mongodb-memory-server downloads a binary on first run
  testTimeout: 60_000,
  forceExit: true,
  detectOpenHandles: true,
  // Collect coverage from src (excluding tests and seed)
  collectCoverageFrom: [
    'api/**/*.ts',
    'middleware/**/*.ts',
    'lib/**/*.ts',
    'utils/**/*.ts',
    '!**/__tests__/**',
    '!**/seed.ts',
  ],
  coverageDirectory: '../coverage',
  coverageReporters: ['text', 'lcov', 'html'],
}

export default config
