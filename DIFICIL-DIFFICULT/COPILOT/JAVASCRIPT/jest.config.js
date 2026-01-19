export default {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/index.js'
  ],
  testMatch: [
    '**/__tests__/**/*.test.js'
  ],
  transform: {},
  testTimeout: 10000,
  globalTeardown: './__tests__/teardown.js',
  forceExit: true
};
