import type { Config } from 'jest';

const config: Config = {
    preset:          'ts-jest',
    testEnvironment: 'node',
    testMatch:       ['**/*.test.ts'],
    collectCoverageFrom: [
        '**/*.ts',
        '!server.ts',
        '!**/*.test.ts',
        '!jest.config.ts',
        '!dist/**',
    ],
    coverageReporters: ['text', 'lcov'],
};

export default config;

