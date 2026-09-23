/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: 'src',
  // prisma/ holds the curriculum importer, which runs with ts-node outside the build.
  roots: ['<rootDir>', '<rootDir>/../prisma'],
  testRegex: '.*\\.spec\\.ts$',
  moduleNameMapper: { '^@bjj/shared$': '<rootDir>/../../../packages/shared/dist/index.js' },
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.json' }] },
};
