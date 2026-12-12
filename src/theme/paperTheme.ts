import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";
import { brandColors } from "./tokens";

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  dark: false,
  colors: {
    ...MD3LightTheme.colors,
    primary: brandColors.primary,
    onPrimary: "#FFFFFF",
    primaryContainer: "#F5DFEF",
    onPrimaryContainer: "#3D1233",
    secondary: brandColors.secondary,
    onSecondary: "#FFFFFF",
    secondaryContainer: "#FAECD6",
    onSecondaryContainer: "#4D3208",
    background: "#FBF9FA",
    surface: "#FFFFFF",
    surfaceVariant: "#F3EDF4",
    outlineVariant: "#E6DCE9",
    error: brandColors.danger,
  },
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  dark: true,
  colors: {
    ...MD3DarkTheme.colors,
    primary: brandColors.primaryDark,
    onPrimary: "#3D1233",
    primaryContainer: "#542148",
    onPrimaryContainer: "#F9E5F4",
    secondary: brandColors.secondaryDark,
    onSecondary: "#3E2804",
    secondaryContainer: "#5B3E10",
    onSecondaryContainer: "#FCEBD1",
    background: "#131016",
    surface: "#1D1822",
    surfaceVariant: "#2B2432",
    outlineVariant: "#3A3142",
    error: "#F2B8B5",
  },
};
