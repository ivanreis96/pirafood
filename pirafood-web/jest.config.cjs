module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { jsx: 'react-jsx', module: 'commonjs' } }],
  },
  moduleNameMapper: {
    '^@/config/environment$': '<rootDir>/src/config/environment.mock.ts',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@pirafood/contracts$': '<rootDir>/../pirafood-contracts/src/index.ts',
    '\\.(css|less|scss)$': 'identity-obj-proxy',
  },
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
};
