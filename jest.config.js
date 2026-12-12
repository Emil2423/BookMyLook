module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  testMatch: ["**/__tests__/**/*.(test|spec).[jt]s?(x)"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-native-paper|@expo/vector-icons|react-native-gifted-charts|react-native-maps)",
  ],
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/app/**/_layout.tsx",
  ],
  coverageThreshold: {
    "./src/utils/": {
      statements: 75,
      lines: 75,
      functions: 75,
    },
    "./src/store/": {
      statements: 75,
      lines: 75,
      functions: 75,
    },
    "./src/api/": {
      statements: 75,
      lines: 75,
      functions: 75,
    },
  },
};
