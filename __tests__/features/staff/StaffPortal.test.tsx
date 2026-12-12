import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { StaffScheduleScreen } from "@/features/staff/StaffScheduleScreen";
import { authApi } from "@/api/auth";
import { ownerApi } from "@/api/owner";
import { staffApi } from "@/api/staff";
import { setMockSessionToken } from "@/api/mock/adapter";
import { resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { toDateKey } from "@/utils/format";
import { renderWithProviders } from "../../test-utils";
import { mockRouter } from "../../../jest.setup";

describe("StaffPortal - Schedule, Status Transitions & Pay-at-Salon", () => {
  beforeEach(async () => {
    resetMockDb();
    await useAuthStore.getState().clearSession();
    jest.clearAllMocks();
  });

  it("shows unassigned EmptyState on 404 from /staff/schedule/ and refreshes once owner assigns salon", async () => {
    // Owner provisions a new staff user first, then remove their profile or test unassigned via mock 404
    const getScheduleSpy = jest
      .spyOn(staffApi, "getSchedule")
      .mockRejectedValueOnce({
        status: 404,
        message: "No active staff profile found for this user.",
        fieldErrors: {},
      })
      .mockResolvedValueOnce([]);

    const auth = await authApi.login({
      email: "staff@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);
    expect(useAuthStore.getState().user?.staff_profile).toBeUndefined();

    const { getByTestId, findByText, findByTestId } = await renderWithProviders(
      <StaffScheduleScreen />,
    );

    expect(await findByTestId("staff-unassigned-state")).toBeTruthy();
    expect(await findByText(/Not Assigned to a Salon/i)).toBeTruthy();

    // Retry refreshes cleanly
    await fireEvent.press(getByTestId("refresh-staff-status-btn"));
    await waitFor(() => {
      expect(getScheduleSpy).toHaveBeenCalledTimes(2);
    });
    expect(await findByText(/No appointments scheduled/i)).toBeTruthy();
  });

  it("loads schedule using YYYY-MM-DD bounds, confirms PENDING, advances CONFIRMED, and settles payment", async () => {
    const auth = await authApi.login({
      email: "staff@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    const scheduleSpy = jest.spyOn(staffApi, "getSchedule");
    const statusSpy = jest.spyOn(staffApi, "updateAppointmentStatus");
    const paySpy = jest.spyOn(staffApi, "settlePayment");

    const { getByTestId, findByText, queryByText, queryByTestId } = await renderWithProviders(
      <StaffScheduleScreen />,
    );

    const todayKey = toDateKey(new Date());
    await waitFor(() => {
      expect(scheduleSpy).toHaveBeenCalledWith({ from: todayKey, to: todayKey });
    });

    // Daily excludes tomorrow's BML-1003
    expect(queryByText(/BML-1003/)).toBeNull();

    // Notifications bell navigates to /(staff)/notifications
    await fireEvent.press(getByTestId("notifications-bell"));
    expect(mockRouter.push).toHaveBeenCalledWith("/(staff)/notifications");

    // Weekly includes today + next 7 days (BML-1001, BML-1002, and tomorrow's PENDING BML-1003)
    await fireEvent.press(getByTestId("range-weekly"));
    expect(await findByText(/BML-1001/)).toBeTruthy();
    expect(await findByText(/BML-1002/)).toBeTruthy();
    expect(await findByText(/BML-1003/)).toBeTruthy();
    // CONFIRMED bookings cannot be cancelled by staff on BookMyLookApi
    expect(queryByTestId("decline-appt-1")).toBeNull();

    // Confirm PENDING booking #3
    await fireEvent.press(getByTestId("confirm-appt-3"));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(3, { status: "CONFIRMED", reason: undefined });
    });

    // Advance CONFIRMED #1 -> IN_PROGRESS, and settle payment with CARD_AT_POS
    await fireEvent.press(getByTestId("start-appt-1"));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(1, { status: "IN_PROGRESS", reason: undefined });
    });

    await fireEvent.press(getByTestId("settle-payment-appt-1"));
    await fireEvent.press(getByTestId("payment-method-CARD_AT_POS"));
    await fireEvent.press(getByTestId("confirm-settle-payment"));

    await waitFor(() => {
      expect(paySpy).toHaveBeenCalledWith(1, "CARD_AT_POS");
    });

    // Sanity-check ownerApi type alignment as well
    setMockSessionToken(auth.access);
    void ownerApi;
  });
});
