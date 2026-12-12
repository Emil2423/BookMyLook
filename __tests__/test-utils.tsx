import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PaperProvider } from "react-native-paper";
import { I18nextProvider } from "react-i18next";
import { render, type RenderOptions } from "@testing-library/react-native";
import i18n from "@/i18n";
import { lightTheme } from "@/theme/paperTheme";

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
        gcTime: 0,
      },
    },
  });
}

export async function renderWithProviders(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, "wrapper"> & { queryClient?: QueryClient },
) {
  const client = options?.queryClient ?? createTestQueryClient();
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        <PaperProvider theme={lightTheme}>{children}</PaperProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );

  const utils = await render(ui, { wrapper: Wrapper, ...options });
  return {
    queryClient: client,
    ...utils,
  };
}
