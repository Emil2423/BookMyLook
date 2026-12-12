import React from "react";
import { Text } from "react-native";
import { RoleGuard } from "@/components/RoleGuard";
import { useAuthStore } from "@/store/authStore";
import { renderWithProviders } from "../test-utils";

describe("RoleGuard", () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      role: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isHydrated: true,
    });
  });

  it("redirects unauthenticated users to /(auth)/login", async () => {
    const { getByTestId, queryByText } = await renderWithProviders(
      <RoleGuard allowedRoles={["CUSTOMER"]}>
        <Text>Protected Screen</Text>
      </RoleGuard>,
    );

    expect(getByTestId("router-redirect").props.children).toBe("/(auth)/login");
    expect(queryByText("Protected Screen")).toBeNull();
  });

  it("redirects mismatched role to its own portal home route", async () => {
    useAuthStore.setState({
      isHydrated: true,
      isAuthenticated: true,
      role: "STAFF",
      accessToken: "t",
      refreshToken: "r",
      user: {
        id: 2,
        full_name: "Staff",
        email: "staff@bookmylook.az",
        phone: "+99450",
        role: "STAFF",
        is_active: true,
        created_at: "",
        last_login: null,
      },
    });

    const { getByTestId, queryByText } = await renderWithProviders(
      <RoleGuard allowedRoles={["OWNER"]}>
        <Text>Owner Only</Text>
      </RoleGuard>,
    );

    expect(getByTestId("router-redirect").props.children).toBe("/(staff)/schedule");
    expect(queryByText("Owner Only")).toBeNull();
  });

  it("renders children when user role is allowed", async () => {
    useAuthStore.setState({
      isHydrated: true,
      isAuthenticated: true,
      role: "OWNER",
      accessToken: "t",
      refreshToken: "r",
      user: {
        id: 3,
        full_name: "Owner",
        email: "owner@bookmylook.az",
        phone: "+99455",
        role: "OWNER",
        is_active: true,
        created_at: "",
        last_login: null,
      },
    });

    const { getByText } = await renderWithProviders(
      <RoleGuard allowedRoles={["OWNER"]}>
        <Text>Owner Dashboard</Text>
      </RoleGuard>,
    );

    expect(getByText("Owner Dashboard")).toBeTruthy();
  });
});
