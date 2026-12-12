import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { LoginScreen } from "@/features/auth/LoginScreen";
import { RegisterScreen } from "@/features/auth/RegisterScreen";
import { resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { mockRouter } from "../../../jest.setup";
import { renderWithProviders } from "../../test-utils";

describe("Auth screens", () => {
  beforeEach(async () => {
    resetMockDb();
    await useAuthStore.getState().clearSession();
    jest.clearAllMocks();
  });

  it("quick-fills Owner demo credentials, logs in, and routes to /(owner)/overview", async () => {
    const { getByTestId } = await renderWithProviders(<LoginScreen />);

    await fireEvent.press(getByTestId("demo-fill-OWNER"));
    await fireEvent.press(getByTestId("login-submit"));

    await waitFor(() => {
      expect(useAuthStore.getState().role).toBe("OWNER");
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(mockRouter.replace).toHaveBeenCalledWith("/(owner)/overview");
  });

  it("validates register inputs, excludes ADMIN and STAFF roles, and registers new CUSTOMER", async () => {
    const { getByTestId, queryByTestId, findByText } = await renderWithProviders(
      <RegisterScreen />,
    );

    expect(queryByTestId("role-chip-ADMIN")).toBeNull();
    expect(queryByTestId("role-chip-STAFF")).toBeNull();
    expect(getByTestId("role-chip-CUSTOMER")).toBeTruthy();
    expect(getByTestId("role-chip-OWNER")).toBeTruthy();
    expect(await findByText(/added directly by their salon owner/i)).toBeTruthy();

    await fireEvent.changeText(getByTestId("register-fullname"), "Nihad");
    await fireEvent.changeText(getByTestId("register-email"), "bad-email");
    await fireEvent.changeText(getByTestId("register-phone"), "123");
    await fireEvent.changeText(getByTestId("register-password"), "short");
    await fireEvent.press(getByTestId("register-submit"));

    expect(await findByText(/valid email/i)).toBeTruthy();

    await fireEvent.changeText(getByTestId("register-fullname"), "Nihad Aliyev");
    await fireEvent.changeText(getByTestId("register-email"), "nihad@bookmylook.az");
    await fireEvent.changeText(getByTestId("register-phone"), "+994505551122");
    await fireEvent.changeText(getByTestId("register-password"), "Password123!");
    await fireEvent.press(getByTestId("register-submit"));

    await waitFor(() => {
      expect(useAuthStore.getState().user?.email).toBe("nihad@bookmylook.az");
    });
    expect(useAuthStore.getState().role).toBe("CUSTOMER");
    expect(mockRouter.replace).toHaveBeenCalledWith("/(customer)/explore");
  });
});
