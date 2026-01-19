/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  collectCoverage: true,
  collectCoverageFrom: [
    'server/**/*.js',
    '!server/scripts/**',
  ],
  coverageDirectory: 'coverage',
  setupFiles: ['<rootDir>/tests/setupEnv.js'],
};
