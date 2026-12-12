process.env.EXPO_PUBLIC_API_URL = "http://localhost:8000/api";
process.env.EXPO_PUBLIC_USE_MOCK_API = "true";

// Mock expo-secure-store with in-memory storage
const mockSecureStoreMap = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecureStoreMap.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureStoreMap.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureStoreMap.delete(key);
  }),
  __reset: () => mockSecureStoreMap.clear(),
}));

// Mock @react-native-async-storage/async-storage
const mockAsyncStoreMap = new Map<string, string>();
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockAsyncStoreMap.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockAsyncStoreMap.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockAsyncStoreMap.delete(key);
    }),
    clear: jest.fn(async () => {
      mockAsyncStoreMap.clear();
    }),
  },
}));

// Mock expo-location
jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3, High: 4 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 40.3777, longitude: 49.8519 },
  })),
}));

// Mock expo-image-picker
jest.mock("expo-image-picker", () => ({
  MediaTypeOptions: { Images: "Images" },
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: "file:///mock-photo.jpg", fileName: "mock-photo.jpg", mimeType: "image/jpeg" }],
  })),
  launchCameraAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: "file:///mock-camera.jpg", fileName: "mock-camera.jpg", mimeType: "image/jpeg" }],
  })),
}));

// Mock expo-notifications
jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: "ExponentPushToken[mock-token-123]" })),
  scheduleNotificationAsync: jest.fn(async () => "notif-id-1"),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
}));

// Mock expo-clipboard
jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(async () => true),
  getStringAsync: jest.fn(async () => ""),
}));

// Mock expo-haptics
jest.mock("expo-haptics", () => ({
  ImpactFeedbackStyle: { Light: "Light", Medium: "Medium", Heavy: "Heavy" },
  NotificationFeedbackType: { Success: "Success", Warning: "Warning", Error: "Error" },
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
}));

// Mock expo-blur
jest.mock("expo-blur", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    BlurView: ({ children, ...props }: { children?: unknown; [key: string]: unknown }) =>
      React.createElement(View, { testID: props.testID ?? "mock-blur-view", ...props }, children),
  };
});

// Mock expo-font & @expo-google-fonts/plus-jakarta-sans
jest.mock("expo-font", () => ({
  useFonts: jest.fn(() => [true, null]),
  loadAsync: jest.fn(async () => undefined),
  isLoaded: jest.fn(() => true),
}));

jest.mock("@expo-google-fonts/plus-jakarta-sans", () => ({
  useFonts: jest.fn(() => [true, null]),
  PlusJakartaSans_400Regular: "PlusJakartaSans_400Regular",
  PlusJakartaSans_500Medium: "PlusJakartaSans_500Medium",
  PlusJakartaSans_600SemiBold: "PlusJakartaSans_600SemiBold",
  PlusJakartaSans_700Bold: "PlusJakartaSans_700Bold",
}));

// Mock expo-constants
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    expoConfig: {
      extra: { eas: { projectId: "mock-eas-project-id" } },
    },
    appOwnership: "expo",
  },
}));

// Mock expo-router
export const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
  setParams: jest.fn(),
};

jest.mock("expo-router", () => ({
  __esModule: true,
  useRouter: () => mockRouter,
  useLocalSearchParams: jest.fn(() => ({})),
  useSegments: jest.fn(() => []),
  usePathname: jest.fn(() => "/"),
  Redirect: ({ href }: { href: string }) => {
    const React = require("react");
    const { Text } = require("react-native");
    return React.createElement(Text, { testID: "router-redirect" }, href);
  },
  Link: ({ children }: { children: unknown }) => children,
  Tabs: Object.assign(({ children }: { children: unknown }) => children, {
    Screen: () => null,
  }),
  Stack: Object.assign(({ children }: { children: unknown }) => children, {
    Screen: () => null,
  }),
  Slot: () => null,
}));

// Mock react-native-maps
jest.mock("react-native-maps", () => {
  const React = require("react");
  const { View } = require("react-native");
  const MockMapView = ({ children, ...props }: { children?: unknown }) =>
    React.createElement(View, { testID: "mock-map-view", ...props }, children);
  const MockMarker = ({ children, ...props }: { children?: unknown }) =>
    React.createElement(View, { testID: "mock-map-marker", ...props }, children);
  return {
    __esModule: true,
    default: MockMapView,
    Marker: MockMarker,
    PROVIDER_GOOGLE: "google",
  };
});

// Mock react-native-gifted-charts
jest.mock("react-native-gifted-charts", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    BarChart: (props: Record<string, unknown>) =>
      React.createElement(View, { testID: "mock-bar-chart", ...props }),
    LineChart: (props: Record<string, unknown>) =>
      React.createElement(View, { testID: "mock-line-chart", ...props }),
  };
});

