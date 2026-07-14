module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/../__tests__/server'],
  moduleNameMapper: {
    '^@engine/(.*)$': '<rootDir>/../src/engine/$1',
    '^@ai/(.*)$': '<rootDir>/../src/ai/$1',
  },
};
