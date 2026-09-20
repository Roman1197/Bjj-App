/**
 * Unit tests for the app's pure logic only — no component rendering here. Screens are checked
 * by `pnpm screens`, which renders them for real; see screenshots/README.md.
 */
/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  moduleNameMapper: { '^@bjj/shared$': '<rootDir>/../../../packages/shared/dist/index.js' },
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: { module: 'CommonJS', esModuleInterop: true, strict: true } }],
  },
};
