import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { OwnerServicesScreen } from "@/features/owner/OwnerServicesScreen";
import { OwnerStaffScreen } from "@/features/owner/OwnerStaffScreen";
import { OwnerAnalyticsScreen } from "@/features/owner/OwnerAnalyticsScreen";
import { authApi } from "@/api/auth";
import { ownerApi } from "@/api/owner";
import { getMockDb, resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { useOwnerStore } from "@/store/ownerStore";
import { renderWithProviders } from "../../test-utils";

describe("OwnerManagementAndAnalytics", () => {
  beforeEach(async () => {
    resetMockDb();
    useOwnerStore.getState().setSelectedSalonId(1);
    await useAuthStore.getState().clearSession();
    const auth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);
    jest.clearAllMocks();
  });

  it("validates service price and duration, supports CRUD, and locks when salon is SUSPENDED", async () => {
    const createSpy = jest.spyOn(ownerApi, "createService");
    const updateSpy = jest.spyOn(ownerApi, "updateService");
    const deleteSpy = jest.spyOn(ownerApi, "deleteService");

    const { getByTestId, findByText, findAllByTestId } = await renderWithProviders(
      <OwnerServicesScreen />,
    );

    const existing = await findAllByTestId(/^owner-service-/);
    expect(existing.length).toBeGreaterThan(0);

    // Open Add Service modal
    await fireEvent.press(getByTestId("owner-add-service-btn"));

    // Invalid price (0) and invalid duration (12) -> blocked by Zod
    await fireEvent.changeText(getByTestId("service-name-input"), "Signature Scalp Massage");
    await fireEvent.changeText(getByTestId("service-price-input"), "0");
    await fireEvent.changeText(getByTestId("service-duration-input"), "12");
    await fireEvent.press(getByTestId("save-service-btn"));

    expect(await findByText(/Price must be a positive number/i)).toBeTruthy();
    expect(await findByText(/at least 10 minutes in 5-minute steps/i)).toBeTruthy();
    expect(createSpy).not.toHaveBeenCalled();

    // Valid service saves cleanly
    await fireEvent.changeText(getByTestId("service-price-input"), "35");
    await fireEvent.changeText(getByTestId("service-duration-input"), "25");
    await fireEvent.press(getByTestId("save-service-btn"));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          name: "Signature Scalp Massage",
          price: 35,
          duration_minutes: 25,
        }),
      );
    });

    // Edit and delete seeded service #1
    await fireEvent.press(getByTestId("edit-service-1"));
    await fireEvent.changeText(getByTestId("service-price-input"), "28");
    await fireEvent.press(getByTestId("save-service-btn"));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        1,
        1,
        expect.objectContaining({ price: 28 }),
      );
    });

    await fireEvent.press(getByTestId("delete-service-1"));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(1, 1);
    });

    // Suspended salon locks service mutations
    const db = getMockDb();
    db.salons[0].status = "SUSPENDED";
    const { getByTestId: getSuspendedTestId, findByText: findSuspendedText } =
      await renderWithProviders(<OwnerServicesScreen />);
    expect(await findSuspendedText(/This salon is suspended/i)).toBeTruthy();
    expect(
      getSuspendedTestId("owner-add-service-btn").props.accessibilityState?.disabled,
    ).toBe(true);
  });

  it("displays/copies/regenerates Invite Code and manages staff roster, qualifications, shifts, and time-off", async () => {
    const rotateSpy = jest.spyOn(ownerApi, "rotateInviteCode");
    const addStaffSpy = jest.spyOn(ownerApi, "addStaff");
    const updateStaffSpy = jest.spyOn(ownerApi, "updateStaff");
    const addShiftSpy = jest.spyOn(ownerApi, "addStaffShift");
    const addTimeOffSpy = jest.spyOn(ownerApi, "addStaffTimeOff");
    const removeStaffSpy = jest.spyOn(ownerApi, "removeStaff");

    const { getByTestId, findByText } = await renderWithProviders(<OwnerStaffScreen />);

    // Displays invite code and copies to clipboard
    expect(await findByText(/BML-NIZAMI-101/)).toBeTruthy();
    await fireEvent.press(getByTestId("copy-invite-code-btn"));
    await waitFor(() => {
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith("BML-NIZAMI-101");
    });

    // Regenerates invite code
    await fireEvent.press(getByTestId("regenerate-invite-code-btn"));
    await waitFor(() => {
      expect(rotateSpy).toHaveBeenCalledWith(1);
    });

    // Add staff member
    await fireEvent.press(getByTestId("owner-add-staff-btn"));
    await fireEvent.changeText(getByTestId("add-staff-email-input"), "kamran.barber@bookmylook.az");
    await fireEvent.changeText(getByTestId("add-staff-name-input"), "Kamran Mammadli");
    await fireEvent.press(getByTestId("confirm-add-staff-btn"));

    await waitFor(() => {
      expect(addStaffSpy).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          email: "kamran.barber@bookmylook.az",
          full_name: "Kamran Mammadli",
        }),
      );
    });

    // Assign service qualifications to staff #1
    await fireEvent.press(getByTestId("edit-staff-services-1"));
    await fireEvent.press(getByTestId("staff-qual-svc-2"));
    await fireEvent.press(getByTestId("save-staff-services-btn"));
    await waitFor(() => {
      expect(updateStaffSpy).toHaveBeenCalledWith(
        1,
        1,
        expect.objectContaining({ service_ids: expect.any(Array) }),
      );
    });

    // Assign shift & time-off to staff #1
    await fireEvent.press(getByTestId("add-staff-shift-1"));
    await fireEvent.press(getByTestId("save-staff-shift-btn"));
    await waitFor(() => {
      expect(addShiftSpy).toHaveBeenCalledWith(1, 1, expect.objectContaining({ start_time: "09:00" }));
    });

    await fireEvent.press(getByTestId("add-staff-timeoff-1"));
    await fireEvent.press(getByTestId("staff-timeoff-type-BREAK"));
    await fireEvent.press(getByTestId("save-staff-timeoff-btn"));
    await waitFor(() => {
      expect(addTimeOffSpy).toHaveBeenCalledWith(
        1,
        1,
        expect.objectContaining({ type: "BREAK" }),
      );
    });

    // Remove staff #2
    await fireEvent.press(getByTestId("remove-staff-2"));
    await waitFor(() => {
      expect(removeStaffSpy).toHaveBeenCalledWith(1, 2);
    });
  });

  it("renders OwnerAnalyticsScreen with DRF decimal coercion, daily/monthly toggle, BarCharts, and top staff leaderboard", async () => {
    jest.spyOn(ownerApi, "getAnalytics").mockResolvedValueOnce({
      period: "daily",
      total_revenue: "120.50",
      paid_revenue: "80.25",
      unpaid_revenue: "40.25",
      total_appointments: 4,
      status_breakdown: {
        PENDING: 1,
        CONFIRMED: 2,
        IN_PROGRESS: 0,
        COMPLETED: 1,
        CANCELLED: 0,
        NO_SHOW: 0,
      },
      revenue_series: [
        { label: "Mon", revenue: "50.00", appointments: 2 },
        { label: "Tue", revenue: "70.50", appointments: 2 },
      ],
      peak_hours: [{ hour: "14:00", count: 3 }],
      top_staff: [
        {
          staff_id: 1,
          full_name: "Rashad Aliyev",
          completed_count: 1,
          revenue: "25.00",
          avg_rating: "4.95",
        },
      ],
    });

    const analyticsSpy = jest.spyOn(ownerApi, "getAnalytics");
    const { getByTestId, findByText, findAllByTestId } = await renderWithProviders(
      <OwnerAnalyticsScreen />,
    );

    expect(await findByText(/120\.50 ₼/)).toBeTruthy();
    expect(await findByText(/80\.25 ₼/)).toBeTruthy();
    expect(await findByText(/Rashad Aliyev/)).toBeTruthy();

    const charts = await findAllByTestId("mock-bar-chart");
    expect(charts.length).toBeGreaterThanOrEqual(2);

    await fireEvent.press(getByTestId("analytics-period-monthly"));
    await waitFor(() => {
      expect(analyticsSpy).toHaveBeenCalledWith(1, "monthly");
    });
  });
});
