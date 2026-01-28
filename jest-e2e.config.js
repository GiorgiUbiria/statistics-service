/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  testMatch: ["**/test/**/*.e2e-spec.ts"],
  moduleFileExtensions: ["ts", "js", "json"],
  rootDir: ".",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@core/(.*)$": "<rootDir>/src/core/$1",
    "^@shared/(.*)$": "<rootDir>/src/shared/$1",
    "^@services/(.*)$": "<rootDir>/src/services/$1",
    "^generated/(.*)$": "<rootDir>/generated/$1",
    "^(src)/(.*)$": "<rootDir>/$1/$2"
  },
  setupFilesAfterEnv: ["<rootDir>/test/jest-setup.ts"]
};
